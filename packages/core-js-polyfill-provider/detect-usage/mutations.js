import { pushMultimap } from '../helpers/pattern-matching.js';
import { coreJSImportSubpath, pureImportSubpath } from '../helpers/path-normalize.js';
// Monkey-patch detection: canonicalizes patched receivers through the SAME resolution canons the
// read side uses (`resolveObjectName` for names, `walkStaticReceiverChain` for static containers,
// `reassignmentValueNodes` for the alias value union), so the mutation set and the substitution
// decisions cannot diverge by construction. Replaces the former parallel node-only alias graph.
//
// Two consumers with different needs, and the split is what keeps the cost honest:
//   - SUBSTITUTION (usage-pure) needs the COMPLETE set before it rewrites anything, so it drives a
//     scoped per-site pass. The plugins own that traversal (each dialect collects sites with live
//     paths) and feed `resolveMutationSite`; this module owns every resolution step it takes.
//   - TYPING (both usage methods) asks a yes/no about ONE namespace, and answers it off the cheap
//     census reducer below - `mutationRoots` names every namespace a write in this file could
//     reach, a SUPERSET of what the scoped pass can attribute. No extra walk: the reducer rides
//     the shared per-file census. An over-report only degrades a narrow, which is the safe
//     direction; an under-report would drop a polyfill, so the roots must stay a superset.
import {
  entryToGlobalHint,
  hasOwnStaticDefinition,
  hasConstructorEntry,
  hasNarrowEntry,
  hasNarrowEntryStaticKey,
  NARROW_ENTRY,
  namespaceEntryCarriesStatic,
  hasStaticDefinitionKey,
  hasStaticDefinitions,
  resolve as resolveBuiltIn,
} from '../index.js';
import builtInDefinitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
import knownBuiltInReturnTypes from '@core-js/compat/known-built-in-return-types' with { type: 'json' };
import {
  aliasDeclScope,
  allProxySelectingInit,
  annexBHoistOutrunsBinding,
  arrayLiteralIterableElements,
  arrayLiteralSlotValue,
  assignmentValueDiscarded,
  bindsModuleDefault,
  bindingDeclarationPath,
  boundInvocation,
  bindingLoopAnchor,
  canHoldBuiltIn,
  canonAnswerTable,
  CENSUS_CONTAINER_TYPES,
  CLASS_NODE_TYPES,
  CLASS_DATA_FIELD_TYPES,
  CLASS_FIELD_TYPES,
  classConstructorFunction,
  objectLiteralSlotMember,
  classMayReplaceInstance,
  classReachesItselfUnnamed,
  classStaticCallSlot,
  classStaticsCallable,
  classStaticSlotMember,
  collectFileCensus,
  climbTransparentWrapperPath,
  collectPatternDefaultValues,
  collectForXWriteMembers,
  collectOwnReturns,
  collectParamBindingNames,
  collectVarGuardsToDeclarator,
  computedKeyStaticName,
  createDeclaredNameIndex,
  cycleGuardCuts,
  declarationScopeIn,
  declarationScopesOf,
  defaultImportSourcesOf,
  declaredIdentifierNodes,
  definitionTimeSlotOf,
  EQUALITY_OPERATORS,
  ESCAPED_CONTAINER_NAMES,
  ESCAPED_CTOR_NAMES,
  escapeStampedName,
  closedCallableReferences,
  findNearestVarScopeOwner,
  findEnclosingFunctionLikePath,
  findObjectKeyBeforeSpread,
  objectPropertyReadValue,
  flattenBranchKeys,
  foldedPropertyKeyName,
  followConstIdentifierInit,
  followConstLiteralAlias,
  literalIsFreshAtRead,
  forOfIterableElements,
  forXHeadLoopPath,
  FN_NODE_TYPES,
  FUNCTION_LIKE_NODE_TYPES,
  flattenBranchingValueNodes,
  getFallbackBranchSlots,
  globalProxyNameFromImportSource,
  guardLiteralValue,
  identifierDeclaratorInit,
  identifierReferencedInSubtree,
  IMPORT_SPECIFIER_TYPES,
  immediateInvocationOf,
  inlineCallYieldedContainer,
  invocationCalleeOf,
  invocationNode,
  isApplyForwarderFunction,
  isCallShape,
  isCalleeReference,
  resetProgramApplyForwarders,
  setProgramApplyForwarders,
  callArgumentMayBeObserved,
  calleeParameterMemberRead,
  calleeYieldedContainer,
  callPairing,
  calleeParenWrapped,
  installedWriteValue,
  isPropertyNode,
  isASTNode,
  isBindingPosition,
  isCanonicalGlobalObject,
  isDestructurePattern,
  isGuardedAliasingWrite,
  isMemberAccessNode,
  isMemberMutationContext,
  isMemberWriteOnlyContext,
  inheritedStaticOwner,
  isMutatedStaticPair,
  isMutatedGlobalSlot,
  isNonReferencePosition,
  isNullLiteralNode,
  isQuietLiteralOperand,
  isReassignedBeyondDeclarator,
  isTaggedTemplateTagPosition,
  isBareUndefinedIdentifier,
  isUndefinedNode,
  isVoidExpression,
  isReceiverShapedNode,
  isTopLevelThisContext,
  isTSTypeOnlyIdentifierPath,
  isTypeOnlyImportKind,
  isVarScopeBoundary,
  CENSUS_KEY_NAMES,
  CENSUS_ENUM_RECEIVERS,
  CENSUS_STATIC_RECEIVERS,
  isAmbientBindingShape,
  jsxIdentifierReferencesBinding,
  kebabToCamel,
  literalIdentifierSlots,
  literalValueAt,
  LOCAL_MEMBER_CALLEES,
  memberChainKeys,
  memberKeyName,
  memberReadKeyName,
  mayHaveSideEffects,
  MUTATED_MEMBERS_UNKNOWN,
  MUTATED_STATIC_PINNED,
  mutatedStaticKey,
  mutatedGlobalSlotNames,
  namedContainerOwner,
  nodePositionKey,
  noReassignmentReachesUsage,
  objectLiteralPrototypeValue,
  ownerWritePathIndex,
  ownerSourceWritePath,
  enclosingOwnerWritePath,
  readDecidesWrite,
  readRunsBeforeWrites,
  readRunsDeferredWithin,
  usageCrossesLoopBackEdgeReassign,
  SELECTION_TEST_FIELDS,
  childSpanOwnerIndex,
  statementListOf,
  syntheticNodeAncestry,
  PARAMETER_STATIC_SOURCES,
  WRAPPED_WRITE_NAMES,
  parameterStaticSource,
  paramReturnsTheValue,
  pathOfNode,
  patternBindsName,
  patternHasAnyDefault,
  patternMemberTargetPairs,
  patternReceiverSlotNodes,
  patternSlotHasDefault,
  patternSlotSpreadShifted,
  patternRootKeyPathsFor,
  possibleArrayElements,
  patternSlotTarget,
  patternSlotValues,
  peelFallbackReceiver,
  peelIifeReturnTarget,
  peelNestedSequenceExpressions,
  peelSequenceTail,
  peelToBareExpr,
  peelTransparentExprAncestorPath,
  peelTransparentWrapperPath,
  performsNothing,
  plainSynthKeyName,
  positionalElements,
  NON_WRITABLE_VALUE_GLOBALS,
  POSSIBLE_GLOBAL_OBJECTS,
  PRIMITIVE_LITERAL_TYPES,
  programHasModuleThis,
  programPrologueEndIndex,
  programExposesDeclaration,
  programTopLevelIsRealm,
  initializerReachesRead,
  unwrittenLocalIsUndefined,
  valueIsDroppedAt,
  propertyKeyName,
  provablyPrecedes,
  pureImportEntryOf,
  pureImportEntryOfProgram,
  privateNameSpelling,
  privateStaticSlotMember,
  pureImportSourceEntry,
  reassignmentDominatesUsage,
  reassignmentValueNodes,
  readsConstructorKey,
  readsOffBindingItself,
  receiverSlotRead,
  borrowsReceiverSpan,
  restCopiedValues,
  resolvedCallYieldedContainer,
  rootProgramOf,
  runtimeChainRoot,
  referencesArgumentsObject,
  requireCallSource,
  resolveCallArgument,
  settleWriteNeverRuns,
  singleReturnBodyExpression,
  spineHasOptionalHop,
  standsForNoGlobal,
  staticMemberKeyName,
  supersededWrites,
  synthSlotName,
  testsOriginalStatic,
  testsStaticWriteFlag,
  TS_EXPR_WRAPPERS,
  tsImportEqualsProxyName,
  userRequireAt,
  tsImportEqualsRequireSource,
  unwrapExpressionChain,
  unwrapRuntimeExpr,
  VALUE_FLOW_ASSIGN_OPS,
  varInitDominatesUsage,
  walkAstChildren,
  walkAstNodes,
  walkPatternIdentifiers,
  walkWrittenIdentifiers,
  wksComputedKeyName,
  wrapperLiteralEntries,
  writtenPatternSlotValues,
  writesKeyBefore,
  writesPastCeiling,
  pureReturnBodyValue,
  isRestProperty,
  lookupReadPath,
  patternEdgeSide,
  withReentrantQuestion,
} from '../helpers/ast-patterns.js';
import { localEntryPrefix } from './entries.js';
import { ownOutputTests, ownRepeatedGlobalRead, comparedInvocation, originalStaticFallback } from './own-output.js';
import {
  callYieldedContainer,
  decidedSelectionValue,
  computedKeyWellKnownSymbolName,
  pairedSlotValues,
  globalProxyMemberName,
  capturedRealmConstructor,
  inlineCallReturnExpression,
  inlineInteropCallSource,
  interopDefaultProxyName,
  isStaticPlacement,
  isKnownStaticGlobal,
  MAX_KEY_DEPTH,
  ownChainOptionalObjects,
  peelChainRootValue,
  peelReceiverSequenceTail,
  proxyHopLacksPureEntry,
  pureEntryTarget,
  requireBoundProxyGlobalName,
  resolveBindingToGlobal,
  resolveKey,
  resolveObjectName,
  presenceDecision,
  readFeedsOwnSlotWrite,
  withFreshPresenceQuestion,
  withinAliasWalkBudget,
  writeTargetsReadSlot,
} from './resolve.js';
import { isKnownGlobalName, NATIVE_STATIC_OWNERS, staticMethodUsesReceiver, staticReceiverHint } from './globals.js';
import {
  argIndexForParam,
  canonicalArrayIndex,
  dropLeadingThisParam,
  hasLeadingThisParam,
  literalNodeValue,
  nodeRangeContains,
  PRIMITIVE_WRAPPERS,
} from '../resolve-node-type/base.js';
import { findEnumMember } from '../resolve-node-type/enum-types.js';
import {
  bodyRunsWhileTestHolds,
  canFallThrough,
  isLoopStatement,
  nodeAlwaysHardExits,
  nodeAlwaysReaches,
  subtreeLeavesThroughExit,
} from '../resolve-node-type/exit-analysis.js';
import { precedingSiblingsExitFree } from '../resolve-node-type/straight-line-flow.js';
import {
  bareBuiltInLeft,
  decidedSelection,
  defaultDroppedAsDead,
  importedReceiverSource,
  readRunsAccessor,
  STATIC_WALK_DEPTH,
  walkStaticReceiverChain,
} from './destructure.js';
import { bareReceiverGuardRenders } from './members.js';

// --- Stage 1: cheap shape gate ---
// one scope-less pass deciding whether the SCOPED site traverse can run at all. precision
// matters: property assignment (`this.x =`, `config.port =`) and `Object.keys()` are
// ubiquitous in real code - a shape-only gate fired on nearly every file and the "lazy"
// stage-2 traverse ran everywhere. the gate therefore classifies each mutation target's
// ROOT: a capitalized name, a proxy global, or a local bound to a non-literal value (alias
// candidate) fires; `this.*`, parameters, literal-bound locals and unknown lowercase names
// cannot canonicalize to a built-in downstream and stay silent. object / class containers
// fire only for CHAIN targets (`NS.M.of = 1`) - a bare `config.port = 1` on a literal-bound
// name resolves to nothing

// `Array.prototype` methods that mutate in place, read off the SAME `mutatesElements` flag the type
// tables already carry - the reason a method belongs here is a property of `Array.prototype`, not of
// this pass, so there is nothing to restate locally. that flag is WIDER than repositioning: `push`
// and `pop` change the length without moving any surviving index, so a container they touch loses
// its slots to the wildcard for nothing. an accepted over-report - narrowing it means a second flag
// in the compat data, and the derived set is the reason there is no local list to drift
const ARRAY_REPOSITIONING_METHODS = new Set(Object.entries(knownBuiltInReturnTypes.instanceMethods.Array)
  .filter(([, hint]) => (Array.isArray(hint) ? hint[0] : hint)?.mutatesElements)
  .map(([name]) => name));

const objectMethods = knownBuiltInReturnTypes.instanceMethods.Object;
const SLOT_CHANGING_METHODS = new Set([
  ...ARRAY_REPOSITIONING_METHODS,
  ...Object.keys(objectMethods).filter(name => objectMethods[name].definesKey !== undefined),
]);

// A replacement can be written through an alias whose name says nothing about its value.
const STATIC_GUARD_SLOTS = new Set([
  ...POSSIBLE_GLOBAL_OBJECTS,
  ...Object.entries(knownBuiltInReturnTypes.staticTypeGuards).flatMap(([name, guards]) => [name, ...Object.keys(guards)]),
]);

const GUARD_WRITE_CENSUS = new WeakMap();

const STATIC_OWNERS = [...new Set([
  ...Object.keys(builtInDefinitions.statics),
  ...Object.keys(knownBuiltInReturnTypes.staticTypeGuards),
  ...Object.keys(knownBuiltInReturnTypes.staticMethods),
  ...Object.keys(knownBuiltInReturnTypes.staticProperties),
])];

// Typing also reads native statics for which core-js needs no polyfill entry.
const STATIC_VALUE_SLOTS = new Set([
  ...Object.values(knownBuiltInReturnTypes.staticMethods),
  ...Object.values(knownBuiltInReturnTypes.staticProperties),
].flatMap(Object.keys));

// value shapes that cannot reach a built-in constructor through the resolver: primitives,
// derived expressions, fresh instances and function values. everything ELSE marks the bound
// name as a potential alias (over-fire is just one wasted traverse)
const INERT_VALUE_TYPES = new Set([
  ...PRIMITIVE_LITERAL_TYPES,
  'TemplateLiteral',
  'ArrayExpression',
  'ArrowFunctionExpression',
  'FunctionExpression',
  'NewExpression',
  'UnaryExpression',
  'BinaryExpression',
  'UpdateExpression',
]);

// A CommonJS module starts with a fresh exports object; ESM starts with undefined.
// Before any user code runs, a named read off that receiver cannot supply a mutator.
function initialModuleHelperValues(program, packages) {
  const helpers = new Set();
  if (!programHasModuleThis(program)) return helpers;
  const { body } = program;
  for (let i = programPrologueEndIndex(body); i < body.length; i++) {
    const statement = body[i];
    if (statement.type === 'FunctionDeclaration') continue;
    // A previous pass can have loaded polyfills here. An indirect require can run user code first.
    const load = statement.type === 'ExpressionStatement' ? requireCallSource(statement.expression, undefined, program)
      : statement.type === 'ImportDeclaration' && !statement.specifiers.length ? statement.source.value : null;
    if (load && coreJSImportSubpath(load, packages)?.startsWith('modules/') && !localEntryPrefix(statement).length) continue;
    if (statement.type !== 'VariableDeclaration') break;
    for (const { id, init } of statement.declarations) {
      if (id.type !== 'Identifier') return helpers;
      const value = unwrapRuntimeExpr(init);
      if (!value || FN_NODE_TYPES.has(value.type) || PRIMITIVE_LITERAL_TYPES.has(value.type)) continue;
      const left = unwrapRuntimeExpr(value.left);
      const member = unwrapRuntimeExpr(left?.right);
      if (value.type !== 'LogicalExpression' || value.operator !== '||' || !FN_NODE_TYPES.has(unwrapRuntimeExpr(value.right)?.type)
        || left?.type !== 'LogicalExpression' || left.operator !== '&&' || unwrapRuntimeExpr(left.left)?.type !== 'ThisExpression'
        || !isMemberAccessNode(member) || unwrapRuntimeExpr(member.object)?.type !== 'ThisExpression' || memberKeyName(member) === null
        || Object.hasOwn(Object.prototype, memberKeyName(member)) || member.computed && mayHaveSideEffects(member.property)) return helpers;
      helpers.add(value);
    }
  }
  return helpers;
}

// A bound reader takes no arguments ahead of the caller's. Reflect.get reads a
// property; it has no single return type in the registry. Keep invokers and stores open.
function isBoundStaticReader(node, declared) {
  const binding = boundInvocation(node);
  if (!binding || binding.argsUnknown || binding.args.length) return false;
  const member = binding.callee;
  if (!isMemberAccessNode(member) || member.object.type !== 'Identifier') return false;
  const owner = member.object.name;
  const key = memberKeyName(member);
  if ((owner !== 'Object' && owner !== 'Reflect') || declared.declares(owner)) return false;
  const hint = knownGlobalCallReturn(owner, [key]);
  return owner === 'Reflect' && key === 'get' || !!hint?.inert && !hint.mutatesArgument && !hint.exposesArgument;
}

// a root the walk could not reach at all: it rules NOTHING out, so the point query opens on it
function unnameableRoot() {
  return { unnameable: true, keys: [] };
}

// collect every chain root reachable from a mutation target, FANNING value composites (ternary /
// logical / sequence-tail / assignment-RHS) at ANY position so a nested value-fan root
// (`(c ? globalThis : self).Array.of`) is caught - the cheap gate stays a SUPERSET of the scoped
// value fan stage 3 runs. `keys` is the member path off the root, root-nearest first (an unreadable
// hop contributes `null`): naming and the container-chain check both read it. inline chain-assign
// (`(h = globalThis).Array.of`) follows the RHS the same way the stage-3 value fan does
function collectGateRoots(node, out, programNode, keys = [], depth = 0) {
  // the ONE budget in this walk that guards a real recursion (nested value composites); the
  // caller cannot see what it dropped, so exhaustion reports the unnameable root instead of a
  // silent under-report - "the walk cannot say" is the channel the gate's soundness rides on
  if (depth > 16) {
    out.push(unnameableRoot());
    return out;
  }
  let root = node;
  while (root) {
    switch (root.type) {
      case 'MemberExpression':
      case 'OptionalMemberExpression':
        keys = [memberKeyName(root), ...keys];
        root = root.object;
        continue;
      case 'SequenceExpression':
        if (root.expressions.length) {
          root = root.expressions.at(-1);
          continue;
        }
        break;
      case 'AssignmentExpression':
        if (root.operator === '&&=' || isLogicalInstallOp(root.operator)) collectGateRoots(root.left, out, programNode, keys, depth + 1);
        root = root.right;
        continue;
      case 'ConditionalExpression':
        collectGateRoots(root.consequent, out, programNode, keys, depth + 1);
        collectGateRoots(root.alternate, out, programNode, keys, depth + 1);
        return out;
      case 'LogicalExpression':
        collectGateRoots(root.left, out, programNode, keys, depth + 1);
        collectGateRoots(root.right, out, programNode, keys, depth + 1);
        return out;
      case 'ParenthesizedExpression':
      case 'ChainExpression':
        root = root.expression;
        continue;
      default:
        if (TS_EXPR_WRAPPERS.has(root.type)) {
          root = root.expression;
          continue;
        }
    }
    break;
  }
  switch (root?.type) {
    case 'SpreadElement':
      out.push(unnameableRoot());
      break;
    case 'Identifier':
      out.push({ name: root.name, keys });
      break;
    // a CALL-rooted target (`getArr().from = patch`) is opaque to the cheap name heuristics.
    // whether the scoped stage can name it is decided by the CALLEE - it inlines a call only
    // through one that resolves to a function LITERAL, inline or under a name this file binds -
    // so the callee is reported and the verdict left to the reader, which knows every binding
    // ... a TAGGED TEMPLATE is a call spelled otherwise: its tag is the callee, and the scoped
    // stage pairs its expressions like arguments (`tag\`\${ Array }\`.from = patched`)
    case 'CallExpression':
    case 'OptionalCallExpression':
    case 'TaggedTemplateExpression': {
      // The scoped pass follows the invoked function behind call/apply/bind too. Naming
      // the invoker property here would incorrectly rule that function's return out.
      const callee = peelToBareExpr(callPairing(root, programNode)?.callee);
      out.push({
        name: '',
        keys,
        callRooted: true,
        calleeName: callee?.type === 'Identifier' ? callee.name : null,
        calleeIsFunction: callee?.type === 'FunctionExpression' || callee?.type === 'ArrowFunctionExpression',
        calleeIsDefault: isMemberAccessNode(callee) && memberKeyName(callee) === 'default',
      });
      break;
    }
    // top-level `this` IS the global proxy on the scoped side (the read canon's pragmatic
    // assumption) - report the root so `result` can fire on built-in-shaped keys off it
    case 'ThisExpression':
      out.push({ name: '', keys, thisRooted: true });
      break;
    default:
  }
  return out;
}

// the namespace NAME of a mutator callee (`Object` / `Reflect`) through the ONE read-side canon
// for every namespace shape: a bare name (SHADOW-AWARE - a local `Object` binding resolves to its
// init, not the global namespace, which subsumes a separate shadow veto), a const alias
// (`const O = Object`), and proxy-global member chains - direct (`globalThis.Reflect.set`),
// aliased (`const g = globalThis; g.Reflect.set`), hopped (`globalThis.self.Reflect.set`) or
// computed (`globalThis["Object"]`). `(0, Object).assign` peels its sequence first
function peeledNamespaceName(node, ctx) {
  return resolveObjectName({ objectNode: peelToBareExpr(node), scope: ctx.scope, adapter: ctx.adapter, path: ctx.path });
}

// resolve a mutation-target key through the SAME binding-aware canon the read side uses, so a
// const-aliased (`const k = 'from'`) or comma-sequence (`[(eff(), 'from')]`) key tracks the
// same `name.key` the resolver would otherwise substitute - the gate stays symmetric per method. the key
// belongs to the receiver it is spelled on, never to every constructor: an unrelated `opts.assign` write must not
// disable `Object.assign` (a rejected workaround)
function mutationKeyName(keyNode, computed, ctx) {
  return resolveKey({
    node: keyNode,
    computed,
    scope: ctx.scope,
    adapter: ctx.adapter,
    path: ctx.path,
    resolveStaticKey: ctx.resolveStaticKey ?? null,
  });
}

// the value positions that hand a reference OUT of this file's own frames, where a write through
// it can never spell the container's name here: a return / yield to the caller, a module export, a
// class field the instance carries, a throw's catch binding. a concise arrow body IS its return
function handedOutValues(node) {
  switch (node.type) {
    case 'ArrowFunctionExpression':
      return node.body && node.body.type !== 'BlockStatement' ? [node.body] : [];
    case 'ExportDefaultDeclaration': return exportedValues(node.declaration);
    case 'ExportNamedDeclaration':
      return node.declaration ? exportedValues(node.declaration)
        : (node.specifiers ?? []).map(specifier => specifier.local);
    case 'PropertyDefinition': case 'ClassProperty':
      // A static private field does not publish its value. Later returns or stores of that
      // value still escape; OXC represents this field with the same type as a public one.
      return node.static && privateNameSpelling(node.key) !== null ? [] : [node.value];
    default: return [node.argument];
  }
}

// what an exported DECLARATION hands out: the NAMES it binds, whatever shape binds them. the
// `export { box }` spelling of the same fact arrives through a specifier, and enumerating only
// that one left `export const box = { ... }` handing its container out unrecorded
function exportedValues(declaration) {
  if (!declaration) return [];
  if (declaration.type === 'VariableDeclaration') {
    const names = [];
    const { declarations } = declaration;
    if (declarations) for (const declarator of declarations) walkPatternIdentifiers(declarator.id, id => names.push(id));
    return names;
  }
  return declaration.id ? [declaration.id] : [declaration];
}

// census-reducer form: the per-node collection runs from the shared file-census walk, the
// verdict is computed once in `result` over everything collected. `packages` (main pkg +
// additionalPackages prefixes) keeps the import-alias recognition in lockstep with the scoped
// canon - without it a user-aliased global-proxy entry never fires the gate

// A method can be detached and called later on a tracked container. Known names
// identify array mutators and accessor installers; an unresolved name can be either.
function memberReadMayChangeSlots(node, invoked) {
  if (!node.computed) return node.property?.type === 'Identifier' && SLOT_CHANGING_METHODS.has(node.property.name);
  // a computed IDENTIFIER key reads the slot named by its VALUE, which the scope-less census cannot
  // fold - that is an unreadable key, not the slot spelled by the variable's own name. a numeric
  // literal stays a plain slot read; a foldable spelling resolves like the plain form
  const prop = node.property;
  const name = computedKeyStaticName(prop) ?? (prop?.type === 'Identifier' ? null : plainSynthKeyName(prop));
  if (name !== null) return SLOT_CHANGING_METHODS.has(name);
  // An invoked own method may write the container even when its name cannot be a built-in mutator.
  if (invoked || prop?.type !== 'BinaryExpression' || prop.operator !== '+') return true;
  const left = literalNodeValue(unwrapRuntimeExpr(prop.left));
  const right = literalNodeValue(unwrapRuntimeExpr(prop.right));
  // A numeric operand rules out these names. A string fixes their prefix or suffix.
  if (typeof left === 'number' || typeof right === 'number' || typeof left === 'bigint' || typeof right === 'bigint') return false;
  if (typeof left !== 'string' && typeof right !== 'string') return true;
  for (const method of SLOT_CHANGING_METHODS) {
    if ((typeof left !== 'string' || method.startsWith(left)) && (typeof right !== 'string' || method.endsWith(right))) return true;
  }
  return false;
}

// a spread argument installs its LITERAL's elements (`b.push(...[v])`); other arguments
// install themselves
function spreadInstallValues(args) {
  const values = [];
  for (const argument of args) {
    if (argument?.type === 'SpreadElement') {
      const spreadee = unwrapRuntimeExpr(argument.argument);
      if (spreadee?.type === 'ArrayExpression') values.push(...spreadee.elements);
    } else values.push(argument);
  }
  return values;
}

// Explicit Object/Reflect stores expose their installed values independently of key deopts.
// Known keys still invalidate slots when getter returns or unknown sources cannot prove a value.
// Unknown keys still store the known value, under the ordinary write graph's wildcard.
// Accessor returns belong only to the escape graph, never to a proof of a stored data value.
export function mutatorInstalledValues(namespace, method, args, { definite = false, accessors = false } = {}) {
  if (namespace !== 'Object' && namespace !== 'Reflect') return [];
  if (method !== 'defineProperty' && method !== 'defineProperties' && method !== 'assign' && method !== 'set') return [];
  const entries = [];
  const target = mutatorTarget(method, args);
  if (!target) return entries;
  const keyNode = unwrapRuntimeExpr(args[1]);
  const installedKey = computedKeyStaticName(keyNode) ?? (keyNode?.type === 'Identifier' ? null : plainSynthKeyName(keyNode));
  function descriptorValues(node) {
    const descriptor = unwrapRuntimeExpr(node);
    if (descriptor?.type !== 'ObjectExpression') return [null];
    // Definite stores preserve the existing data slot's attributes. Other descriptor
    // fields can make a later assignment fail, even on an initially fresh object.
    if (definite && (descriptor.properties.length !== 1 || descriptor.properties[0].computed)) return [null];
    const prop = findObjectKeyBeforeSpread(descriptor.properties, item => foldedPropertyKeyName(item) === 'value'
      || accessors && foldedPropertyKeyName(item) === 'get'
      || foldedPropertyKeyName(item) === null);
    if (accessors && prop && foldedPropertyKeyName(prop) === 'get') {
      const getter = unwrapRuntimeExpr(prop.kind === 'method' || prop.method ? prop.value ?? prop
        : objectPropertyReadValue(prop, { preservesBody: true }));
      return getter && FUNCTION_LIKE_NODE_TYPES.has(getter.type) ? calleeReturnValues(getter) : [null];
    }
    if (prop && foldedPropertyKeyName(prop) === 'value' && (prop.method || prop.kind === 'method')) return [prop.value ?? prop];
    return [prop && foldedPropertyKeyName(prop) === 'value' && prop.kind !== 'get' && prop.kind !== 'set'
      ? objectPropertyReadValue(prop) : null];
  }
  if ((namespace === 'Object' || namespace === 'Reflect') && method === 'defineProperty') {
    for (const value of descriptorValues(args[2])) entries.push({ targetNode: target, key: installedKey, value });
  } else if (namespace === 'Reflect' && method === 'set') {
    if (args[2]) entries.push({ targetNode: target, key: installedKey, value: args[2] });
  } else if (namespace === 'Object' && (method === 'assign' || method === 'defineProperties')) {
    for (const source of method === 'assign' ? args.slice(1) : [args[1]]) {
      const literal = unwrapRuntimeExpr(source);
      if (literal?.type !== 'ObjectExpression') {
        entries.push({ targetNode: target, key: null, value: null });
        continue;
      }
      for (const prop of literal.properties) {
        const key = foldedPropertyKeyName(prop);
        const data = (prop.type === 'ObjectProperty' || prop.type === 'Property')
          && prop.kind !== 'get' && prop.kind !== 'set' && !prop.method;
        if (data && !prop.computed && key === '__proto__' && !prop.shorthand) continue;
        const values = definite && (!data || prop.computed) ? [null]
          : method === 'assign' ? [objectPropertyReadValue(prop, { preservesBody: true })]
          : data ? descriptorValues(prop.value) : [null];
        for (const value of values) entries.push({ targetNode: target, key, value });
      }
    }
  }
  return entries;
}

// the slot writes of an explicit store, for the builtin the call resolved to: every written key
// and its value as an assignment records them (`mutatorInstalledValues`), on each chain the target lands on as
// a member write's target does (`writeTargetChains`: `Object.assign(box.inner, { C: Map })` writes
// `box.inner.C`, `Object.assign(c ? a : b, ...)` either arm's); literal assign sources include getter returns,
// since the original call still evaluates each getter. `owned`: every key and value is readable, so the target
// needs no generic call escape beside them
function explicitStoreWrites({ namespace, method, args }) {
  const assign = namespace === 'Object' && method === 'assign';
  const entries = mutatorInstalledValues(namespace, method, args, { accessors: true });
  const target = unwrapRuntimeExpr(mutatorTarget(method, args));
  if (!target || (!assign && !entries.length)) return null;
  // a source or descriptor the walk cannot read carries keys or values it cannot name, and THEN the
  // generic escape is the only sound record; `Object.assign(w)` with no source at all writes nothing
  // and owns the target
  const owned = assign ? args.slice(1).every(source => unwrapRuntimeExpr(source)?.type === 'ObjectExpression')
    : mutatorInstalledValues(namespace, method, args).every(({ key, value }) => key !== null && value !== null);
  return { target, chains: writeTargetChains(target), entries, owned };
}

// the `.call` / `.apply` and immediately invoked `.bind` spellings, recorded from the invocation itself (the member
// read's frame cannot see its grandparent): value args past the receiver for `.call`, the
// args-array's elements for `.apply`. `recordReceiver` takes the mutator's receiver NODE - a
// name or a member chain - with the values the invocation installs
function recordHopInvocation(node, recordReceiver, aliases = null) {
  const outer = peelToBareExpr(node.callee);
  const bound = isCallShape(outer);
  const hop = bound ? peelToBareExpr(outer.callee) : outer;
  if (!isMemberAccessNode(hop)) return;
  const key = memberKeyName(hop);
  if (bound ? key !== 'bind' : key !== 'call' && key !== 'apply') return;
  const pairing = callPairing(node);
  if (!pairing?.thisArg) return;
  const methods = aliases && pairing.callee?.type === 'Identifier' ? readValues(aliases, pairing.callee, new Set()) : [pairing.callee];
  for (const method of methods) if (isMemberAccessNode(method) && memberReadMayChangeSlots(method, true)) {
    recordReceiver(unwrapRuntimeExpr(pairing.thisArg), spreadInstallValues(pairing.args), method);
  }
}

// Constructor values handed outside tracked reads require their statics on the pure namespace.
// Collect names on the pristine tree, before either emitter rewrites it. Registration is separate
// from the name sets: side queries share resolution state without publishing their answers there.
const ESCAPE_CENSUS = new WeakMap();
// Receiver reads and captures on the source tree, before rewriting a static method.
export function inheritedReceiverCensus(program) {
  return ESCAPE_CENSUS.get(program);
}

// A present null records this use without a named catalog static.
export function inheritedMethodReadsStatic(program, method, carried) {
  const keys = ESCAPE_CENSUS.get(program.node)?.thisReaders.get(unwrapRuntimeExpr(method.value) ?? method);
  if (keys) for (const key of keys) if (carried(key)) return true;
  return false;
}

export function constructionExposesStatics(program, callee) {
  return readsConstructorKey(program) || (ESCAPE_CENSUS.get(program)?.computedConstructorRead(callee) ?? true);
}

// a parameter pattern nests, and so do the defaults on its slots - the ceiling is the same one the
// census puts on every other descent
const PATTERN_DEFAULT_DEPTH = 8;
const MAX_REST_SOURCE_STEPS = 16;

// the simple alias inits of one file, keyed by its program: an escape reaches the constructor
// reference through however many `const B = A` hops the source spells, and the hops may be written
// after the escape. filled during the walk, read by every stamper AFTER it - both reducers stamp
// from their own `result`, and the graph is complete for either order
const CTOR_ALIAS_INITS = new WeakMap();
const RECORDED_MUTATION_ROOTS = new WeakMap();
// Recursive alias reads use the same reference facts as the stamp walk. The graph owns their
// lifetime, including the definition-time references whose binding scope is not the body scope.
const ALIAS_SCOPE_FACTS = new WeakMap();
// ... and the names whose escape rests on a binding this census cannot ENUMERATE rather than on a
// reference it proved reaches the realm: usage-global owes those a family (it patches the one slot
// every read lands on, so a caller's value is covered too), usage-pure does not - it substitutes
// its minted binding only where the realm is proven, and a value a caller supplies is never it
const GLOBAL_ONLY_CTOR_NAMES = new WeakMap();
// Retained pure values share one name set across both census reducers, regardless of result order.
const HELD_CTOR_NAMES = new WeakMap();
// ... and the same file's `reference -> is this the REALM's value` verdict, for the leaves the
// escape walk lands on. an escaping leaf spelling a name this file BOUND hands out the binding, not
// the constructor: the widening it obliges is owed by the realm's value alone. keyed by program and
// installed during the walk, read by every stamper after it - like the alias graph, the declarations
// it answers from are complete only once the walk is over, and either reducer may stamp first
const REALM_CTOR_REFS = new WeakMap();

// ... and the calls of one file that hand an ARGUMENT straight back, keyed by program: such a call
// IS its argument as a value, so every walk that reaches the call - the escape list, and the alias
// hops a stamp follows on its own - has to read the argument in its place. filled from the walk's
// `result`, like the escape list it feeds
const PASSTHROUGH_CALL_VALUES = new WeakMap();

// ... and the callee each call of one file stands on, where this file spells it. a call's RESULT is
// whatever that callee RETURNS, so a walk reaching the call reaches those returns - without the hop
// the value a call handed on was invisible, and the census paid for it by treating every
// param-bearing function's returns as escaped at the definition
const CALL_CALLEES = new WeakMap();
// ... and the pairing the census read each call through - its program's import table, shadow and
// patch checks, literal spreads expanded: a reader of the call's arguments asks the same one
// (`censusCallPairing`), or a lowered invoker (`_Reflect$apply(f, t, [x])`) places them elsewhere
const CENSUS_PAIRINGS = new WeakMap();
function censusCallPairing(call, program = null) {
  return CENSUS_PAIRINGS.get(call) ?? callPairing(call, program);
}
// ... the builtin each call invokes where it stands on none, paired with its own arguments
const CALL_BUILTINS = new WeakMap();
// ... and the way to have them resolved, and the census's written record finished with them, from another
// reducer's result (see `finalize`)
const CENSUS_FINALIZATION = new WeakMap();
// ... and the written-container record of the mutation census, filed on first ask: what the read side asks
// whether a write may replace a container's slot (`isWrittenContainerSlot`), by declaration - through a plain
// alias of the container (`const v = box.inner`) and a wrapper slot holding it (`{ inner: M }`) alike
const CONTAINER_SLOT_RECORDS = new WeakMap();

// Most queued values are not forwarding calls and need no cycle tracking.
function peelPassthroughCalls(node, passthrough) {
  if (!passthrough?.has(node)) return node;
  const seen = new Set();
  let current = node;
  while (passthrough?.has(current) && !seen.has(current)) {
    seen.add(current);
    current = passthrough.get(current);
  }
  return current;
}

// ... and what this file WROTE into a container's slots, keyed by program, then by the receiver's
// NAME and the key path under it. a write stores its value INSIDE the receiver rather than handing it
// out, so a READ of that slot is where it becomes reachable - what the literal spelled is not all
// such a read lands on. the container leaving is the other half, and it is answered where the write
// is filed rather than here: a name a walk can REACH is a name the source spelled bare, and a bare
// read hands the write to the escape list before any walk starts
const WRITTEN_SLOT_VALUES = new WeakMap();

// ... and the keys a write stores under through a receiver no NAME spells - `this` of a static member,
// a plain function or a literal's method, a call's result: the container it lands on is not the
// census's to name, so that slot of EVERY container reads as written. a `this` of an instance member
// writes the instance, not a container the static walks read - unless the chain reaches the class
// through `.constructor`
const UNROOTED_WRITE_KEYS = new WeakMap();

// the value a position holds where it holds no slot - the falsy left an `&&` hands on, or what a read off
// such a value yields where it does not throw: no write lands on it and no static read off it names a
// constructor. a primitive to every census test, it rides the value lists as their own primitives do
const SLOTLESS_VALUE = Object.freeze({ type: 'NullLiteral' });

// ... and every value of that kind: a primitive or nullish operand - `undefined` and a quiet `void`
// included, while a regex literal is an object - and the marker above
function isSlotlessValue(node) {
  return node === SLOTLESS_VALUE || isUndefinedNode(node)
    || (isQuietLiteralOperand(node) && node.type !== 'RegExpLiteral' && !node.regex);
}

// The literal arms of a selection remain containers even beside a named or opaque arm. Writes through
// the selected binding reach their slots; the other arms keep their existing alias and escape routes.
// An `&&` contributes only its right: its left is selected only where it is slotless (`andRightOnly`).
function containerSelectionLiterals(value) {
  const core = unwrapRuntimeExpr(value);
  if (core?.type !== 'ConditionalExpression' && core?.type !== 'LogicalExpression') return [];
  const arms = flattenBranchingValueNodes([core], { andRightOnly: true })
    .map(arm => literalRootedContainer(arm) ?? unwrapRuntimeExpr(arm));
  return arms.filter(arm => arm?.type === 'ObjectExpression' || arm?.type === 'ArrayExpression');
}

// the chains a write target lands on, each the root and the keys (`staticMemberKeyName`) it spells: a
// sequence stands for its tail, a selection for each of its arms - an `&&` for its right, its left being
// the value only where it is falsy (`andRightOnly`) - a literal spelled in place for the values its slot at
// the next key holds - `(n++, o).M`, `(c ? o : p).M`, `[o][0].M` all write `o.M`. a root none of those name
// stays the chain's own. `readKeys` reads that key path further off the target first, a `null` one unknown
function writeTargetChains(target, readKeys = []) {
  const chains = [];
  const pending = [extendChain(target, readKeys)];
  for (let step = 0; pending.length && step < MAX_WRITE_TARGET_CHAINS; step++) {
    const { root, keys } = pending.pop();
    const arms = flattenBranchingValueNodes([peelReceiverSequenceTail(root)], { andRightOnly: true });
    if (arms.length > 1 || arms[0] !== root) {
      for (const arm of arms) pending.push(extendChain(arm, keys));
    } else if (CENSUS_CONTAINER_TYPES.has(root?.type) && root.type !== 'ClassExpression' && keys.length && keys[0] !== null) {
      for (const value of containerSlotValues(root, keys[0])) pending.push(extendChain(value, keys.slice(1)));
    } else chains.push({ root, keys });
  }
  return chains.length ? chains : [extendChain(target, readKeys)];
}

// the member paths a value stands for as an ALIAS of them, one per chain it spells (`writeTargetChains`):
// the root binding's name and node and the key path under it, a hop no canon names ending the path in
// the wildcard (`slotPathKeys`) - or null for a chain no name roots (a literal, a call, `this`), the value
// the binding holds as its own. `readKeys` reads a key path further off the value first: the path a pattern
// spells down to its binding, a `null` key unknown
function aliasTargetsOf(value, readKeys = []) {
  return writeTargetChains(value, readKeys.map(key => key === null ? null : String(key))).map(({ root, keys }) => {
    return root?.type === 'Identifier' ? { root: root.name, keys: slotPathKeys(keys), node: root } : null;
  });
}
const MAX_WRITE_TARGET_CHAINS = 64;

function extendChain(node, keys) {
  const inner = memberChainKeys(node, hop => staticMemberKeyName(hop) ?? privateNameSpelling(hop.property));
  return { root: inner.root, keys: [...inner.keys, ...keys] };
}

function unrootedWriteKey({ root, keys }, owner) {
  if (root?.type === 'Identifier' || !keys.length) return null;
  if ((root?.type === 'ObjectExpression' || root?.type === 'ArrayExpression') && keys.length === 1) return null;
  if (root?.type === 'ThisExpression' && keys[0] !== 'constructor') {
    const member = owner?.type === 'ClassMethod'
      || owner?.type === 'ClassPrivateMethod'
      || owner?.type === 'MethodDefinition'
      || CLASS_FIELD_TYPES.has(owner?.type);
    if (member && !owner.static) return null;
  }
  const key = keys.at(-1);
  return key === null ? '*' : key;
}

// the values written into slot `path` of the container `name` names: what the census filed under the name
// itself, and what the writes of an alias class land on there through a member path an alias of that class
// spells (`const v = box.inner; v.C = Map` writes `box.inner.C`), read through every such path on the way
// down - one ending in the wildcard (`const v = box[k]`) stands for its last key being any. each step reads a
// strictly shorter suffix, so a cycle of such aliases ends
function writtenSlotValues(written, name, path) {
  const own = written?.get(name)?.get(path) ?? [];
  const edges = PATH_EDGES.get(written)?.get(name);
  if (!edges) return own;
  let memo = PATH_EDGE_READS.get(written);
  if (!memo) PATH_EDGE_READS.set(written, memo = new Map());
  const memoKey = `${ name }\0${ path }`;
  let values = memo.get(memoKey);
  if (!values) {
    const keys = JSON.parse(path);
    const parts = own.length ? [own] : [];
    for (let at = 1; at < keys.length; at++) for (const landing of prefixLandings(edges, keys, at)) {
      const landed = landingValues(written, landing, keys.slice(at), false);
      if (landed.length) parts.push(landed);
    }
    memo.set(memoKey, values = parts.length > 1 ? [...new Set(parts.flat())] : parts[0] ?? own);
  }
  return values;
}

// the landings of the edges a name leaves at the prefix of `keys` of length `at`: the prefix itself, and the
// one ending in the wildcard (`const v = box[k]`), which stands for its last key being any
function prefixLandings(edges, keys, at) {
  const landings = new Set([keys.slice(0, at), [...keys.slice(0, at - 1), '*']].map(prefix => edges.get(JSON.stringify(prefix))));
  landings.delete(undefined);
  return landings;
}

// ... and what the classes landing there hold under the rest of the path, `suffix`: the values of its slot
// (`writtenSlotValues`), or, `under`, every value the container it holds hands out with itself - all their
// records for an empty suffix (`writtenRecordsUnder`). one answer per landing and suffix: a landing ending in
// the wildcard stands under every key of its prefix, so each read below the prefix asks it the same
const LANDING_VALUES = new WeakMap();
function landingValues(written, landing, suffix, under) {
  let memo = LANDING_VALUES.get(landing);
  if (!memo) LANDING_VALUES.set(landing, memo = new Map());
  const memoKey = `${ under ? 'under' : 'slot' }${ JSON.stringify(suffix) }`;
  let values = memo.get(memoKey);
  if (values) return values;
  const found = [];
  for (const names of landing.values()) for (const each of names) {
    if (!under) found.push(writtenSlotValues(written, each, JSON.stringify(suffix)));
    else if (suffix.length) found.push(...writtenGroupsUnder(written, each, suffix));
    else found.push(...writtenRecordsUnder(written, each).flatMap(record => record.values().toArray()));
  }
  memo.set(memoKey, values = [...new Set(found.flat())]);
  return values;
}

// ... and the write records a whole-container escape of `name` hands out: the name's own, and every record
// an alias class lands under it through a member path, at any depth
function writtenRecordsUnder(written, name) {
  const records = [];
  const seen = new Set([name]);
  const pending = [name];
  while (pending.length) {
    const each = pending.pop();
    const record = written?.get(each);
    if (record) records.push(record);
    const landings = PATH_EDGES.get(written)?.get(each)?.values();
    if (!landings) continue;
    for (const landing of landings) {
      for (const names of landing.values()) for (const next of names) if (!seen.has(next)) {
        seen.add(next);
        pending.push(next);
      }
    }
  }
  return records;
}

// ... and the values the container a member path holds hands out with itself (`box.inner` in `box.inner.C =
// Map; use(box.inner)`), in groups a walk takes each once: every list the name files strictly under the path,
// every value of a class landing at or under it, and what a class landing at a prefix of it holds under the
// rest (`landingValues`). a write through a key no canon names is filed for the whole container, its depth
// lost (`fileChainWrite`): the slot it lands in is the read's own, which no member path hands out. one answer
// per record, name and path
function writtenGroupsUnder(written, name, keys) {
  if (!written) return [];
  const index = writtenPathIndex(written, name);
  const path = JSON.stringify(keys);
  let groups = index.answers.get(path);
  if (groups) return groups;
  groups = [];
  const edges = PATH_EDGES.get(written)?.get(name);
  // ... a landing on an unknown key of the path's parent included: it may hold the slot the path names
  const landings = new Set(edges && keys.at(-1) !== '*' ? [edges.get(JSON.stringify([...keys.slice(0, -1), '*']))] : []);
  const items = index.under.get(path);
  if (items) for (const item of items) {
    if (Array.isArray(item)) groups.push(item);
    else landings.add(item);
  }
  landings.delete(undefined);
  for (const landing of landings) groups.push(landingValues(written, landing, [], true));
  if (edges) for (let at = 1; at < keys.length; at++) for (const landing of prefixLandings(edges, keys, at)) {
    groups.push(landingValues(written, landing, keys.slice(at), true));
  }
  index.answers.set(path, groups);
  return groups;
}

// ... over a name's write lists and edges filed by every path they stand under: a list under each proper
// prefix of its own path, an edge under each prefix of its own and itself - each beside the same prefix with
// its last key unknown. a wildcard only ever ends a path, so a key ending in one is a wildcard prefix, or an
// edge spelling that same unknown slot - both standing under it
const WRITTEN_PATH_INDEX = new WeakMap();
function writtenPathIndex(written, name) {
  let byName = WRITTEN_PATH_INDEX.get(written);
  if (!byName) WRITTEN_PATH_INDEX.set(written, byName = new Map());
  let index = byName.get(name);
  if (index) return index;
  byName.set(name, index = { under: new Map(), answers: new Map() });
  function fileUnder(keys, length, item) {
    for (const prefix of [keys.slice(0, length), [...keys.slice(0, length - 1), '*']]) {
      const key = JSON.stringify(prefix);
      let items = index.under.get(key);
      if (!items) index.under.set(key, items = new Set());
      items.add(item);
    }
  }
  const paths = written.get(name);
  if (paths) for (const [path, list] of paths) {
    const keys = JSON.parse(path);
    for (let length = 1; length < keys.length; length++) fileUnder(keys, length, list);
  }
  const edges = PATH_EDGES.get(written)?.get(name);
  if (edges) for (const [prefix, landing] of edges) {
    const keys = JSON.parse(prefix);
    for (let length = 1; length <= keys.length; length++) fileUnder(keys, length, landing);
  }
  return index;
}

// the member paths the writes of an alias class land under, by the root name each path spells: the key path
// as the written record spells it -> the name lists of the classes landing there (`drawAliasClasses`)
const PATH_EDGES = new WeakMap();
// ... and the slot reads already answered through them, the record being final by then
const PATH_EDGE_READS = new WeakMap();

// the realm globals the writes filed under each name of a census's written record may store, read through
// the value canon (`const I = Iterator`, `globalThis.Map` and `c ? Map : Set` store their globals): whether
// a name stores a constructor by name - a global with a narrow entry, `Reflect` too: all a static read back
// through another spelling of the slot owes statics for in pure - or any global owning statics, which a
// global read back owes, and whether any name does. each is answered once per record, which is final
// before anyone asks (`finalize`). the classes are drawn by a name's own writes (`writtenNameStoresCtor`),
// and a class storing a constructor lands on the classes of the name a member path of it roots in, so once
// they are drawn (`drawAliasClasses`) that name stores an owner of statics too (`landedCtor`, read by
// `writtenNameStoresOwner`). whether a name's writes carry a constructor inside a container they store is
// asked apart (`containersHolding`)
const STORED_GLOBALS = new WeakMap();
function storedGlobalFacts(written) {
  let facts = STORED_GLOBALS.get(written);
  if (!facts) {
    facts = {
      scope: null,
      globals: new Map(),
      containers: new Map(),
      mayOwn: new Map(),
      ownerWalk: null,
      ctor: null,
      owner: null,
      landedCtor: new Set(),
    };
    STORED_GLOBALS.set(written, facts);
  }
  return facts;
}
// ... with the containers those writes may use to carry a static owner kept beside.
// The shared owner test rejects inert aliases before expanding every value for every store.
function writtenNameGlobals(written, name) {
  const facts = storedGlobalFacts(written);
  let globals = facts.globals.get(name);
  if (!globals) {
    globals = new Set();
    const containers = [];
    const lists = written.get(name)?.values();
    if (lists) for (const values of lists) for (const value of values) {
      if (!slotMayOwn(facts, installedWriteValue(value))) continue;
      for (const global of writtenValueGlobals(facts.scope, value, containers)) globals.add(global);
    }
    facts.globals.set(name, globals);
    facts.containers.set(name, containers);
  }
  return globals;
}
// ... the globals one written value may stand for, in the program `scope` names: only a reference, a call
// that may hand one back or a spelling forwarding another position's value (`forwardedValuePositions`) can
// stand for a global - and a binding of this build's own pure import stands for the one its entry names
// (`pureEntryOf`): `_Iterator` is how a prior pass spells `Iterator`, which a pass over its output reads alike.
// a container stands for no global itself: given `containers`, those the value is or holds are collected there
function writtenValueGlobals(scope, value, containers = null) {
  const held = unwrapRuntimeExpr(installedWriteValue(value));
  if (containers && CENSUS_CONTAINER_TYPES.has(held?.type)) {
    containers.push(held);
    return [];
  }
  const reference = held?.type === 'Identifier' || isMemberAccessNode(held);
  if (!reference && held?.type !== 'CallExpression' && !forwardedValuePositions(held)) return [];
  const { pureEntryOf } = ALIAS_SCOPE_FACTS.get(scope.aliases);
  return readValues(scope.aliases, held, new Set()).flatMap(node => {
    if (!CENSUS_CONTAINER_TYPES.has(node.type)) return [realmGlobalName(scope.programNode, node) ?? entryToGlobalHint(pureEntryOf(node))];
    containers?.push(node);
    return [];
  }).filter(Boolean);
}
// ... and the containers among `containers` holding a global owning statics that `holds` accepts in a slot
// (`containerSlotNodes`) or under one, nested containers included: the slots of each container are read once
// however many containers hold it - only those that may hold such a global at all (`slotMayOwn`) - and a container
// holding one makes every container above it hold one too
function containersHolding(written, containers, holds) {
  const facts = storedGlobalFacts(written);
  const { scope } = facts;
  const below = new Map();
  const holding = new Set();
  const pending = [...containers];
  while (pending.length) {
    const container = pending.pop();
    if (below.has(container)) continue;
    const inner = [];
    const globals = containerSlotNodes(container).filter(slot => slotMayOwn(facts, slot))
      .flatMap(slot => writtenValueGlobals(scope, slot, inner));
    if (globals.some(holds)) holding.add(container);
    below.set(container, inner);
    pending.push(...inner);
  }
  const above = new Map();
  for (const [container, inner] of below) for (const each of inner) {
    let list = above.get(each);
    if (!list) above.set(each, list = []);
    list.push(container);
  }
  const climbing = [...holding];
  while (climbing.length) {
    const parents = above.get(climbing.pop());
    if (parents) for (const container of parents) if (!holding.has(container)) {
      holding.add(container);
      climbing.push(container);
    }
  }
  return holding;
}
// may a value stand for a global owning statics, or hold one in a container - under any number of containers and
// names - as the value canon reads it (`writtenValueGlobals` through `readValues`): told by spelling, ahead of any
// alias walk. a slot whose spelling is inert, or a function, may not; a container may where a slot of it may
// (`containerMayOwn`); a call handing an argument straight back where the argument may; a reference where it names
// a global owning statics or a pure import, or a name some value of which may (`nameMayOwn`); a member read where
// its key names such a global or the interop wrapper's default; an arm of a spelling forwarding another position
// where the arm may; any other value where it imports a pure entry. the canon answers every other value with no
// such global, under no container - a member read, a call and a name with no global their own spelling does not
// name. `facts` are the record's stored globals, which keep each answer
function slotMayOwn(facts, value) {
  const type = value?.type;
  if (!type || INERT_VALUE_TYPES.has(type) && !CENSUS_CONTAINER_TYPES.has(type) || FUNCTION_LIKE_NODE_TYPES.has(type)) return false;
  return valueMayOwn(facts, value);
}
function valueMayOwn(facts, value) {
  const { scope } = facts;
  const { passthrough, pureEntryOf } = ALIAS_SCOPE_FACTS.get(scope.aliases);
  // a call handing an argument straight back is that argument, and it stands below the call: the peel ends
  let node = unwrapRuntimeExpr(value);
  for (let next = peelPassthroughCalls(node, passthrough); next !== node; next = peelPassthroughCalls(node, passthrough)) {
    node = unwrapRuntimeExpr(next);
  }
  if (!node?.type) return false;
  if (CENSUS_CONTAINER_TYPES.has(node.type)) return containerMayOwn(facts, node);
  if (node.type === 'Identifier') {
    return ownsStatics(node.name) || !!pureEntryOf(node) || nameMayOwn(facts, node.name);
  }
  const arms = forwardedValuePositions(node);
  if (arms) return arms.some(arm => valueMayOwn(facts, arm));
  if (!isMemberAccessNode(node)) return !!pureEntryOf(node);
  const key = staticMemberKeyName(node);
  return key === 'default' || key !== null && ownsStatics(key);
}
// ... of a container, by its slots (`containerSlotNodes`), and of a name, by every value the census recorded for
// it under any binding - a pattern's pairing by `patternMayOwn`, any other value with no node of its own (an opaque
// source) may
function containerMayOwn(facts, container) {
  return askOwner(facts, container, () => containerSlotNodes(container).some(slot => slotMayOwn(facts, slot)));
}
function nameMayOwn(facts, name) {
  return askOwner(facts, `owner\0${ name }`, () => (facts.scope.aliases.get(name) ?? [])
    .some(({ value }) => value?.type ? valueMayOwn(facts, value) : !value?.pattern || patternMayOwn(facts, value, name)));
}
// one answer per key - a container, a name under a question - `compute` asking it. a key met again while it is
// still asked answers that it may not: the least answer over a cycle, which no alias walk widens - a walk meeting
// a name again stands for that name's own spelling, asked beside it. an answer that leaned on such a key is kept
// only once that key is answered, with it: each key of a cycle reaches all of them. a question deeper than the
// ceiling answers that it may
const OWNER_QUESTION_DEPTH = 256;
function askOwner(facts, key, compute) {
  const known = facts.mayOwn.get(key);
  if (known !== undefined) return known;
  facts.ownerWalk ??= { asking: new Map(), leaning: new Map(), lows: [], held: [] };
  const { asking, leaning, lows, held } = facts.ownerWalk;
  const met = asking.get(key) ?? leaning.get(key);
  if (met !== undefined) {
    lows[lows.length - 1] = Math.min(lows.at(-1), met);
    return false;
  }
  const depth = lows.length;
  if (depth >= OWNER_QUESTION_DEPTH) return true;
  asking.set(key, depth);
  lows.push(depth);
  held.push(key);
  const owns = compute();
  const low = lows.pop();
  asking.delete(key);
  if (low < depth) {
    lows[depth - 1] = Math.min(lows[depth - 1], low);
    if (owns) facts.mayOwn.set(key, true);
    else leaning.set(key, low);
    return owns;
  }
  for (let each = held.pop(); ; each = held.pop()) {
    leaning.delete(each);
    facts.mayOwn.set(each, owns);
    if (each === key) return owns;
  }
}
// ... and of the binding `name` a pattern takes off its source (`storedValues`): a default the pattern spells may;
// the read of the source along a key path down to the binding names a global by its last key - one naming a global
// owning statics, the interop wrapper's default, or a key no canon folds may; and a slot the source may hand it
// may (`sourceMayHandOwner`)
function patternMayOwn(facts, { pattern, source }, name) {
  if (collectPatternDefaultValues(pattern, []).some(fallback => valueMayOwn(facts, fallback))) return true;
  const paths = patternRootKeyPathsFor(pattern, name, null);
  return !paths || paths.some(keys => keys.some(key => key === 'default' || ownsStatics(key))) || sourceMayHandOwner(facts, source);
}
// ... whether a source may hand a pattern a slot that may (`pairedSources`): a container whose slot may, an
// invocation - the literal its callee yields, an argument filling one - and a position or a name standing for
// either; a name's pattern pairing may
function sourceMayHandOwner(facts, value) {
  const { passthrough } = ALIAS_SCOPE_FACTS.get(facts.scope.aliases);
  let node = unwrapRuntimeExpr(value);
  for (let next = peelPassthroughCalls(node, passthrough); next !== node; next = peelPassthroughCalls(node, passthrough)) {
    node = unwrapRuntimeExpr(next);
  }
  if (!node?.type) return false;
  if (CENSUS_CONTAINER_TYPES.has(node.type)) return containerMayOwn(facts, node);
  if (node.type === 'Identifier') {
    return askOwner(facts, `source\0${ node.name }`, () => (facts.scope.aliases.get(node.name) ?? [])
      .some(({ value: held }) => !held?.type || sourceMayHandOwner(facts, held)));
  }
  const arms = forwardedValuePositions(node);
  return arms ? arms.some(arm => sourceMayHandOwner(facts, arm)) : !!invocationNode(node);
}
function constructorByName(global) {
  return hasNarrowEntry(global) || hasNarrowEntry(global, 'global');
}
// ... asked of every name a container spells: one answer per global
const OWNS_STATICS = new Map();
function ownsStatics(global) {
  let owns = OWNS_STATICS.get(global);
  if (owns === undefined) {
    owns = constructorByName(global) || hasStaticDefinitions(global);
    if (isKnownGlobalName(global)) OWNS_STATICS.set(global, owns);
  }
  return owns;
}
function writtenNameStoresCtor(written, name) {
  return writtenNameGlobals(written, name).values().some(constructorByName);
}
function writtenNameStoresOwner(written, name) {
  return writtenNameGlobals(written, name).values().some(ownsStatics) || storedGlobalFacts(written).landedCtor.has(name);
}
// ... and whether a write lands under a name at all, whatever it stores: its own, or those of a class storing a
// constructor that lands under it through a member path (`landedCtor`)
function writtenNameStoresAny(written, name) {
  return written.has(name) || storedGlobalFacts(written).landedCtor.has(name);
}
function writtenStoresCtor(written) {
  const facts = storedGlobalFacts(written);
  facts.ctor ??= written.keys().some(name => writtenNameStoresCtor(written, name));
  return facts.ctor;
}
function writtenStoresOwner(written) {
  const facts = storedGlobalFacts(written);
  facts.owner ??= written.keys().some(name => writtenNameGlobals(written, name).values().some(ownsStatics));
  return facts.owner;
}

// the longer of two lists with the shorter one's items appended: an item moves only from the shorter side,
// so merging lists along the unions moves each item a logarithmic number of times
function joinedLists(one, other) {
  const longer = one.length < other.length ? other : one;
  for (const item of longer === one ? other : one) longer.push(item);
  return longer;
}

// a write through one name of a container lands on the container every name a plain alias ties to it
// reads (`const a = o; a.g = Map` is a write of `o.g`), so a read through one binding owes the writes
// filed under every name of its alias class (`aliasWriteNames`). the class ties BINDINGS, keyed as the
// walks key them: tied by spelling, namesakes in unrelated scopes chained every local `i`, `start` and
// `index` of a file into one class, and a walk reaching any of them took the writes of all.
// a name holding a selection of names (`const v = c ? a : b`) lands a write on whichever arm it holds, so
// it ties those arms in, and one holding a member path (`const v = box.inner`, or a binding a pattern takes
// off one: `const { inner: v } = box`) lands it on the slot under that path, which a read takes through the
// edge the path leaves (`PATH_EDGES`) - every alias target the value spells (`aliasTargetsOf`): an arm, a
// sequence's tail, the slot of a literal spelled in place.
// each such route only once an end of it touches a static owner - while code writes through selections and
// member aliases everywhere, and a tie shares each arm's own writes with the others: the class of the alias
// stores a constructor by name, bare or inside a container it writes, all a read back through the route owes
// statics for, or the binding the route lands on holds a static owner in a slot of a container it stores, which
// a write through the route replaces, so a static read back off that slot is no longer the one the literal
// spelled. a class stores once a name of it does - by its own writes, or by those of a storing class landing
// under it through a path - and touches once it stores, a binding of it holds, or a path it took lands on a
// class that touches. a route waits in the classes of both its ends and is drawn the moment either touches,
// once: drawn by size-merged unions over compressed parents, the classes cost near-linear time however the
// ties chain
const ALIAS_WRITE_CLASSES = new WeakMap();
function drawAliasClasses(written, aliases) {
  const parent = new Map();
  const nameOf = new Map();
  // a class's facts by its root: its size and names, the routes waiting for it to touch, the paths it took
  // and those whose roots it has not landed on yet, whether it stores and whether it touches
  const classOf = new Map();
  const rootsOfName = new Map();
  const ready = [];
  function find(key) {
    let root = key;
    while (parent.has(root)) root = parent.get(root);
    for (let step = key; step !== root;) {
      const next = parent.get(step);
      parent.set(step, root);
      step = next;
    }
    return root;
  }
  // the binding `key` of `name` joins the classes, as a class of its own until a tie merges it
  function register(key, name) {
    if (nameOf.has(key)) return key;
    nameOf.set(key, name);
    const stores = writtenNameStoresCtor(written, name);
    classOf.set(key, { size: 1, names: new Set([name]), routes: [], landing: [], taken: [], stores, touches: stores });
    let roots = rootsOfName.get(name);
    if (!roots) rootsOfName.set(name, roots = new Set());
    roots.add(key);
    return key;
  }
  // queues a class whose routes or paths no longer wait
  function settle(root) {
    const facts = classOf.get(root);
    if (facts.touches && facts.routes.length || facts.stores && facts.landing.length) ready.push(root);
  }
  function union(one, other) {
    let into = find(one);
    let from = find(other);
    if (into === from) return;
    if (classOf.get(into).size < classOf.get(from).size) {
      const smaller = into;
      into = from;
      from = smaller;
    }
    const big = classOf.get(into);
    const small = classOf.get(from);
    parent.set(from, into);
    classOf.delete(from);
    big.size += small.size;
    for (const name of small.names) {
      big.names.add(name);
      const roots = rootsOfName.get(name);
      roots.delete(from);
      roots.add(into);
    }
    big.routes = joinedLists(big.routes, small.routes);
    big.landing = joinedLists(big.landing, small.landing);
    big.taken = joinedLists(big.taken, small.taken);
    big.stores ||= small.stores;
    big.touches ||= small.touches;
    settle(into);
  }
  // the class of `key` touches - and with `stores` stores as well, which touches too
  function touch(key, stores = false) {
    const facts = classOf.get(find(key));
    if (facts.touches && (facts.stores || !stores)) return;
    facts.touches = true;
    facts.stores ||= stores;
    settle(find(key));
  }
  // the key a reference standing in an entry's own scope resolves the name to
  function entryKey(name, owner) {
    return aliasBindingKey(aliases, name, owner === null ? [] : [owner]);
  }
  // ... and the one a reference node resolves it to, in the scope it stands in
  function referenceKey(node) {
    return aliasBindingKey(aliases, node.name, aliasReferenceScopes(aliases, node));
  }
  function tie(from, name, target) {
    const to = referenceKey(target);
    register(from, name);
    register(to, target.name);
    union(from, to);
  }
  // a route of the binding `from` to an alias target its value spells, waiting in both classes until one
  // touches
  function route(item) {
    const { from, name, path, to } = item;
    register(from, name);
    register(to, path.root);
    if (classOf.get(find(from)).touches || classOf.get(find(to)).touches) return draw(item);
    classOf.get(find(from)).routes.push(item);
    classOf.get(find(to)).routes.push(item);
  }
  // a target with no keys is the name itself, tied like a plain alias; a member path is taken, its root landed
  // on once the class stores, and the class touches where the binding it lands on does
  function draw(item) {
    if (item.drawn) return;
    item.drawn = true;
    const { from, to, path } = item;
    if (!path.keys.length) return union(from, to);
    const facts = classOf.get(find(from));
    facts.taken.push(path);
    facts.landing.push(path);
    if (classOf.get(find(to)).touches) touch(from);
    settle(find(from));
  }
  // the values of the file that spell routes, each with its binding, in the record's order: every alias target a
  // value spells for it (`aliasTargetsOf`), and every one a pattern's source spells down the key path to the
  // binding (`const { inner: v } = box` is `box.inner`) - a default keeps the path, a write landing on the
  // default's fresh object instead only over-counts; a rest or a key the canon cannot fold stands for some slot
  // under the source, its wildcard. the routes themselves are keyed and read only where some may touch
  const spelled = [];
  function fromOf(entry) {
    entry.from ??= entryKey(entry.name, entry.owner);
    return entry.from;
  }
  function pathsOf(entry) {
    if (entry.paths) return entry.paths;
    const { pattern, name, value } = entry;
    if (!pattern) return entry.paths = aliasTargetsOf(value).filter(Boolean);
    const keyPaths = patternRootKeyPathsFor(pattern, name, null) ?? [[null]];
    return entry.paths = keyPaths.flatMap(keys => aliasTargetsOf(value, keys)).filter(Boolean);
  }
  function routesOf(entry) {
    return pathsOf(entry).map(path => ({ from: fromOf(entry), name: entry.name, path, to: referenceKey(path.node), drawn: false }));
  }
  // ... and the names a value's routes land on, without walking a pattern down to each binding where its source
  // roots every path at names (one answer per source); a source spelled as a literal names them by the path
  const sourceRoots = new Map();
  function landingNames(entry) {
    if (!entry.pattern) return pathsOf(entry).map(path => path.root);
    let roots = sourceRoots.get(entry.value);
    if (!roots) sourceRoots.set(entry.value, roots = aliasTargetsOf(entry.value).map(path => path?.root));
    return roots.includes(undefined) ? pathsOf(entry).map(path => path.root) : roots;
  }
  // the writes of a storing class land under `name`: it stores what that class does, and so does every class
  // holding it
  function land(name) {
    const { landedCtor } = storedGlobalFacts(written);
    if (landedCtor.has(name)) return;
    landedCtor.add(name);
    const roots = rootsOfName.get(name);
    if (roots) for (const root of roots) touch(root, true);
  }
  // ... and, of the values a binding holds itself, those whose arms may be containers, with those containers
  const holding = [];
  const { passthrough } = ALIAS_SCOPE_FACTS.get(aliases);
  const storesCtor = writtenStoresCtor(written);
  for (const [name, entries] of aliases) {
    const { byOwner, unowned } = entryOwnerIndex(entries);
    for (const [owner, owned] of [...byOwner, [null, unowned]]) for (const [, { value, paired }] of owned) {
      if (paired) continue;
      const target = value?.type ? unwrapRuntimeExpr(installedWriteValue(value)) : null;
      if (target?.type === 'Identifier') tie(entryKey(name, owner), name, target);
      else if (value?.pattern) spelled.push({ name, owner, pattern: value.pattern, value: value.source });
      else if (target) {
        // an inert value spells no route and holds no container - but a construction handing an argument back
        const { type } = target;
        if (INERT_VALUE_TYPES.has(type) && !CENSUS_CONTAINER_TYPES.has(type) && !passthrough?.has(target)) continue;
        if (getFallbackBranchSlots(target) || isMemberAccessNode(target)) spelled.push({ name, owner, value: target });
        const containers = containerArms(target, passthrough);
        if (containers?.length) holding.push({ name, owner, containers });
      }
    }
  }
  // the names standing for one of `names`: those, and every name a plain alias ties to one of them
  function namesTiedTo(names) {
    const tied = new Set(names);
    for (const root of new Set(names.values().flatMap(name => rootsOfName.get(name) ?? []).map(key => find(key)))) {
      for (const name of classOf.get(root).names) tied.add(name);
    }
    return tied;
  }
  // ... none of which touches in a file where no name stores a constructor, no route starts from a binding whose
  // class writes one inside a container - a write through the route lands that container on the slot the route
  // reaches (`via.C = { D: Map }`), and its constructors leave with whatever hands that slot out - and none lands
  // on a name holding a static owner in a container: the classes are then the plain ties alone, and the routes
  // cost no class of their own. whether a container holds such a global is asked only of one whose spelling may
  // (`containerMayOwn`), every container answered once (`containersHolding`): of the containers the written names
  // store - every name's once none stores a constructor, else those of the names a route starts from, which the
  // filing reads anyway - and of those the bindings a route may land on hold themselves
  function touchEnds() {
    const facts = storedGlobalFacts(written);
    const { containers } = facts;
    const asked = storesCtor ? namesTiedTo(new Set(spelled.map(({ name }) => name))).values().filter(name => written.has(name))
      : written.keys();
    const storing = asked.filter(name => writtenNameGlobals(written, name)
      && containers.get(name).some(container => containerMayOwn(facts, container))).toArray();
    const carried = storing.length ? containersHolding(written, storing.flatMap(name => containers.get(name)), constructorByName) : null;
    const carrying = new Set(storing.filter(name => containers.get(name).some(container => carried.has(container))));
    const carryingNames = carrying.size ? namesTiedTo(carrying) : null;
    const carriers = carryingNames ? spelled.filter(entry => carryingNames.has(entry.name)
      && [...classOf.get(find(fromOf(entry)))?.names ?? [entry.name]].some(name => carrying.has(name))) : [];
    // where a route may land: where its paths root once the routes are filed anyway, else a root of a chain its
    // value spells (`chainRoots`) or a name a plain alias ties to one - the routes landing on a holder asked after
    const roots = new Set();
    function landsOn(entry) {
      if (!storesCtor) return chainRoots(entry.value, roots);
      for (const path of pathsOf(entry)) roots.add(path.root);
      return true;
    }
    const landable = holding.length > 0 && spelled.every(landsOn) ? namesTiedTo(roots) : null;
    const owning = holding.filter(({ name, containers: held }) => (!landable || landable.has(name))
      && held.some(container => containerMayOwn(facts, container)));
    const owned = owning.length ? containersHolding(written, owning.flatMap(({ containers: held }) => held), ownsStatics) : null;
    const owners = owning.filter(({ containers: held }) => held.some(container => owned.has(container)));
    const ownerNames = owners.length && !storesCtor ? namesTiedTo(new Set(owners.map(({ name }) => name))) : null;
    const standing = ownerNames && namesTiedTo(new Set(spelled.filter(({ value }) => {
      const landing = new Set();
      return !chainRoots(value, landing) || landing.values().some(name => ownerNames.has(name));
    }).flatMap(landingNames)));
    const holders = ownerNames ? owners.filter(({ name }) => standing.has(name)) : owners;
    for (const entry of carriers) touch(register(fromOf(entry), entry.name), true);
    for (const { name, owner } of holders) touch(register(entryKey(name, owner), name));
    return carriers.length > 0 || holders.length > 0;
  }
  // ... and a file writing no slot at all has nothing for a route to carry
  if (written.size && (touchEnds() || storesCtor)) for (const entry of spelled) for (const item of routesOf(entry)) route(item);
  // a class is queued only once its routes or paths no longer wait (`settle`), and neither fact is ever undone
  while (ready.length) {
    const facts = classOf.get(find(ready.pop()));
    if (facts.touches) {
      const { routes: waiting } = facts;
      facts.routes = [];
      for (const item of waiting) draw(item);
    }
    if (facts.stores) {
      const { landing } = facts;
      facts.landing = [];
      for (const path of landing) land(path.root);
    }
  }
  publishAliasClasses(written, { keys: nameOf.keys(), find, classOf });
}

// the containers a value a binding stores may be itself - an arm a selection may yield or what a call hands straight
// back (`peelPassthroughCalls`) included: a write lands on a container's slot, never on the global a name aliases,
// and the bindings a value reaches through names hold what they hold - the alias classes carry that further, a tie
// or a route at a time. an inert value that is no container, a member read and a call handing nothing straight
// back are none, and no selection or passthrough call makes them one
function containerArms(value, passthrough) {
  if (getFallbackBranchSlots(value) || value.type === 'AssignmentExpression') {
    return flattenBranchingValueNodes([value], { andRightOnly: true })
      .map(arm => peelPassthroughCalls(unwrapRuntimeExpr(arm), passthrough)).filter(held => CENSUS_CONTAINER_TYPES.has(held?.type));
  }
  const held = peelPassthroughCalls(value, passthrough);
  return CENSUS_CONTAINER_TYPES.has(held?.type) ? [held] : null;
}

// the names a route a value spells may land on, added to `names`: the roots of the chains it spells as
// `writeTargetChains` walks them - an arm of a selection, a sequence's tail, every slot of a literal read in place,
// no key asked - or false where a chain is past the ceiling, and may land anywhere
function chainRoots(node, names, depth = 0) {
  if (depth > MAX_WRITE_TARGET_CHAINS) return false;
  const root = peelReceiverSequenceTail(runtimeChainRoot(node));
  if (root?.type === 'Identifier') {
    names.add(root.name);
    return true;
  }
  if (!getFallbackBranchSlots(root) && root?.type !== 'AssignmentExpression' && !CENSUS_CONTAINER_TYPES.has(root?.type)) return true;
  const arms = flattenBranchingValueNodes([root], { andRightOnly: true });
  const next = arms.length > 1 || arms[0] !== root ? arms
    : CENSUS_CONTAINER_TYPES.has(root?.type) && root.type !== 'ClassExpression' ? containerSlotNodes(root) : [];
  return next.every(each => chainRoots(each, names, depth + 1));
}

// the drawn classes as the readers take them: the names of the class of every binding key in one with
// more than one name, and the edges the paths a class took up leave - one per root, key path and set of
// names landing there
function publishAliasClasses(written, { keys, find, classOf }) {
  const classes = new Map();
  const shared = new Map();
  for (const key of keys) {
    const root = find(key);
    const { names } = classOf.get(root);
    if (names.size < 2) continue;
    let list = shared.get(root);
    if (!list) shared.set(root, list = [...names]);
    classes.set(key, list);
  }
  ALIAS_WRITE_CLASSES.set(written, classes);
  const edges = new Map();
  for (const [root, { names, taken }] of classOf) if (taken.length) {
    const list = shared.get(root) ?? [...names];
    const namesKey = list.toSorted().join('\0');
    for (const { root: target, keys: path } of taken) {
      let byPrefix = edges.get(target);
      if (!byPrefix) edges.set(target, byPrefix = new Map());
      const prefix = JSON.stringify(path);
      let landing = byPrefix.get(prefix);
      if (!landing) byPrefix.set(prefix, landing = new Map());
      landing.set(namesKey, list);
    }
  }
  if (edges.size) PATH_EDGES.set(written, edges);
}

// the names whose writes a read through the binding `key` of `name` owes: its alias class once
// `drawAliasClasses` drew them, the name alone before
function aliasWriteNames(written, key, name) {
  return ALIAS_WRITE_CLASSES.get(written)?.get(key) ?? [name];
}

// the bindings on one node whose VALUES the escape census cannot enumerate FROM ITS SHAPE: every
// parameter of a function (a caller supplies it), a catch parameter (the throw does) and an import
// local (the other module does). a for-x head binding is the fourth and is recorded from its
// statement, which is where the head is reachable. a construct's OWN name is never one of them - it
// holds the function or class itself. the parameter row is the one with a second question behind it,
// asked once the walk can see WHICH callers exist - `decideParameterAccountability`
function isUnaccountableBinding(id, node) {
  if (FUNCTION_LIKE_NODE_TYPES.has(node.type)) return id !== node.id;
  return node.type === 'CatchClause' || IMPORT_SPECIFIER_TYPES.has(node.type);
}

// ... the half of that question a node's own SHAPE settles, which is every kind but the parameters:
// WHICH caller supplies a parameter is a question about all of this file's references to the
// function, and no node carries that answer. `decideParameterAccountability` gives it once the walk
// has seen them all
function isUnaccountableNonParameter(id, node) {
  return !FUNCTION_LIKE_NODE_TYPES.has(node.type) && isUnaccountableBinding(id, node);
}

// the values a NAME can be called through: a function, and a class whose constructor a `new` runs
function isLocalCallableValue(value) {
  return FUNCTION_LIKE_NODE_TYPES.has(value?.type)
    || value?.type === 'ClassDeclaration' || value?.type === 'ClassExpression';
}

// ... and the other way a construct reaches such a caller without being named: a decorator is handed
// what it hangs off - the class, for a class / member / parameter decorator alike - so whatever the
// decorator expression evaluates to can construct it with arguments of its own
function classCarriesDecorators(node) {
  return handedToDecorators(node);
}

function handedToDecorators(construct) {
  if (construct.decorators?.length) return true;
  if (construct.type !== 'ClassDeclaration' && construct.type !== 'ClassExpression') return false;
  const members = construct.body?.body;
  if (members) for (const member of members) {
    if (member?.decorators?.length) return true;
    const params = member.params ?? member.value?.params;
    if (params) for (const param of params) if (param?.decorators?.length) return true;
  }
  return false;
}

// what every call this file spells puts in each parameter, the DEFAULT a call omits included - the
// pairs a parameter binding takes its values from. `pairings` are the calls as the invocation canon
// reads them. null where a value cannot be named: a REST parameter takes a list rather than a
// value, an unexpanded spread at or inside a paired slot leaves no complete source, as does an
// undecidable list. Parameter properties (`constructor(private x)`) also decline the pairing.
// A parameter the body discards before its first read (`paramDropsTheValue`) pairs with nothing.
// Reuse the census's arguments verdict instead of scanning the body again per parameter.
function parameterValuePairs(host, pairings, aliases, referencesArguments, ignored = null) {
  const pairs = [];
  const params = dropLeadingThisParam(host.params ?? []);
  if (params.every(param => param.type === 'Identifier') && new Set(params.map(param => param.name)).size !== params.length) return null;
  for (const [index, param] of params.entries()) {
    if (param?.type === 'RestElement') return null;
    const bound = param?.type === 'AssignmentPattern' ? param.left : param;
    if (bound?.type !== 'Identifier' && !isDestructurePattern(bound)) return null;
    if (paramDropsTheValue(host, index, referencesArguments)) continue;
    if (param.type === 'AssignmentPattern') pairs.push([bound, param.right]);
    for (const pairing of pairings) {
      const { args, argsUnknown } = pairing;
      if (argsUnknown || args.some((argument, at) => at <= index && argument?.type === 'SpreadElement')) return null;
      if (isDestructurePattern(bound)) {
        const names = collectParamBindingNames([bound]);
        if (!names) return null;
        const values = aliasedValues(aliases, installedWriteValue(args[index]), new Set());
        const shifted = values.some(rhs => [...names].some(id => patternSlotSpreadShifted(bound, rhs, id, { followIifeReturns: true })));
        if (shifted) return null;
      }
      if (args[index] && !ignored?.(host, bound, pairing, args[index])) pairs.push([bound, args[index]]);
    }
  }
  return pairs;
}

// the escape walk's per-file state, keyed by the stamp set the file owns
const ESCAPE_WALK_STATE = new WeakMap();
const ESCAPE_WALK_STEPS = 1e6;

// how many escape walks this process truncated at that ceiling. zero on every corpus we gate, so a
// non-zero reading is a regression report, not a measurement - which is why the runners assert it
// beside their timing bounds: it costs nothing and it does not care how fast the machine is
let censusTruncations = 0;
export function censusWalkTruncations() {
  return censusTruncations;
}
const NO_CHAIN_SLOT = { expanded: true, outside: true, absent: false, values: [] };

// does a write this file spells land on the slot a member chain of a BOUND name reads, or on a
// slot above it - or under one of its keys through a receiver no name spells?
function censusSlotWritten(programNode, aliasInit, member, preserveOwn = false) {
  const { root, keys } = memberChainKeys(member, memberReadKeyName);
  const unrooted = UNROOTED_WRITE_KEYS.get(programNode);
  if (unrooted?.size && keys.some(key => unrooted.has(key ?? '*') || unrooted.has('*'))) return true;
  if (root?.type !== 'Identifier' || keys.includes(null)) return false;
  const written = WRITTEN_SLOT_VALUES.get(programNode);
  const names = aliasWriteNames(written, aliasBindingKey(aliasInit, root.name, aliasReferenceScopes(aliasInit, root)), root.name);
  if (preserveOwn && names.some(name => writtenSlotValues(written, name, '["*"]').length)) return true;
  return keys.map((key, at) => JSON.stringify(keys.slice(0, at + 1))).some((path, at) => names.some(name => {
    const values = writtenSlotValues(written, name, path);
    return values.length > 0 && (!preserveOwn || at < keys.length - 1 || values.some(value => !value));
  }));
}

// An indexed spread and a positional pattern both inherit the iterator of the actual array prototype.
function mayBeArrayPrototype(program, aliases, receiver, definite = false) {
  function matches(node, test) {
    const values = readValues(aliases, node, new Set());
    return definite ? values.length > 0 && values.every(test) : values.some(test);
  }
  return matches(receiver, owner => {
    if (isMemberAccessNode(owner)) return staticMemberKeyName(owner) === 'prototype'
      && matches(owner.object, ctor => realmGlobalName(program, ctor) === 'Array');
    const call = isCallShape(owner) && CALL_BUILTINS.get(program)?.get(owner);
    return call?.method === 'getPrototypeOf' && (call.namespace === 'Object' || call.namespace === 'Reflect')
      && unwrapRuntimeExpr(call.args[0])?.type === 'ArrayExpression';
  });
}

// Only the extra destructuring substitutions need to know about a possible owner.
// Neither a computed property nor a prior import proves a particular slot was replaced.
function possibleRealmSource(programNode, value, pureEntryOf, cache = null, seen = null) {
  const node = peelReceiverSequenceTail(unwrapRuntimeExpr(value));
  const imported = entryToGlobalHint(pureEntryOf(node));
  if (POSSIBLE_GLOBAL_OBJECTS.has(imported)) return { realm: true };
  if (imported === 'Reflect') return { static: true };
  if (!isMemberAccessNode(node)) return null;
  const { root, keys } = memberChainKeys(node, staticMemberKeyName);
  const key = keys.pop();
  if (key !== null && !isKnownGlobalName(key) || keys.some(hop => !POSSIBLE_GLOBAL_OBJECTS.has(hop))) return null;
  const owner = {
    realm: key === null || POSSIBLE_GLOBAL_OBJECTS.has(key),
    static: key === null || !POSSIBLE_GLOBAL_OBJECTS.has(key),
  };
  if (POSSIBLE_GLOBAL_OBJECTS.has(entryToGlobalHint(pureEntryOf(root)))) return owner;
  const aliases = CTOR_ALIAS_INITS.get(programNode);
  const roots = cache ?? ALIAS_SCOPE_FACTS.get(aliases)?.realmRoots ?? new Map();
  const field = key === null ? 'computedRealmSource' : 'namedRealmSource';
  const matches = queryRootValues(aliases, root, roots, seen ? null : field, (arm, found) => {
    if (seen?.has(arm)) return;
    if (key === null && POSSIBLE_GLOBAL_OBJECTS.has(realmGlobalName(programNode, arm, roots))
      || POSSIBLE_GLOBAL_OBJECTS.has(entryToGlobalHint(pureEntryOf(arm)))
      || isMemberAccessNode(arm)
        && withinAliasWalkBudget(() => possibleRealmSource(programNode, arm, pureEntryOf, roots, (seen ?? new Set()).add(arm))?.realm)) {
      found.set(true, true);
    }
  });
  return matches.size ? owner : null;
}

// A possible write only limits the extra destructuring substitutions. The two
// passes see different stages of the alias graph, so each supplies its own roots.
function possibleStoreOwner(programNode, aliases, node, roots) {
  const { pureEntryOf } = ALIAS_SCOPE_FACTS.get(aliases);
  const owners = queryRootValues(aliases, node, roots, 'possibleStoreOwner', (value, found) => {
    const source = realmGlobalName(programNode, value, roots) ?? possibleRealmSource(programNode, value, pureEntryOf, roots);
    if (source) found.set(POSSIBLE_GLOBAL_OBJECTS.has(source) || source.realm && !source.static ? 'realm' : 'static', true);
  });
  return owners.has('realm') ? 'realm' : owners.size > 0;
}

// A source can carry arbitrary keys unless its values are known. Check shared
// bindings once, including sources behind a selected assign or defineProperties.
function dynamicStoreKeys(aliases, entries, method, args, roots) {
  if (entries.every(entry => entry.key !== null)) return false;
  if (method !== 'assign' && method !== 'defineProperties') return true;
  return args.slice(1).some(source => queryRootValues(aliases, source, roots, 'dynamicStoreKeys', (value, found) => {
    if (value.type === 'ObjectExpression' ? value.properties.some(prop => foldedPropertyKeyName(prop) === null)
        : !PRIMITIVE_LITERAL_TYPES.has(value.type)) found.set(true, true);
  }).size);
}

// Both an authored realm and its pure import can supply the same global on a later pass.
function importedRealmMember(read, keyOf, pureEntryOf) {
  if (!isMemberAccessNode(read)) return null;
  const { root, keys } = memberChainKeys(read, keyOf);
  const key = keys.pop();
  return keys.every(hop => POSSIBLE_GLOBAL_OBJECTS.has(hop))
    && POSSIBLE_GLOBAL_OBJECTS.has(entryToGlobalHint(pureEntryOf(root))) ? key : null;
}

// the global a read off the REALM names: a proven realm reference to a known global (`Map`), or a
// member chain off one through proxy hops (`globalThis.Map`, the read a destructure level pairs with
// included) - its root the realm itself or a name of this file standing for it (`const g = globalThis;
// g.Map`, `readsOffRealm`) - or null
function realmGlobalName(programNode, node, cache) {
  const value = peelReceiverSequenceTail(unwrapRuntimeExpr(node));
  const name = value?.type === 'Identifier' ? value.name : isMemberAccessNode(value) ? globalProxyMemberName({ node: value }) : null;
  const root = name && isKnownGlobalName(name) ? runtimeChainRoot(value) : null;
  if (root?.type === 'Identifier' && REALM_CTOR_REFS.get(programNode)?.(root) === 'proven') return name;
  if (!isMemberAccessNode(value)) return null;
  const key = staticMemberKeyName(value);
  // A realm root cannot turn an unrelated key into a global. Reject it before expanding
  // the root's alias graph; container-held constructors are read by their own slot walk.
  if (key === null || !isKnownGlobalName(key)) return null;
  return readsOffRealm(programNode, CTOR_ALIAS_INITS.get(programNode), value, cache) ? key : null;
}

// does a member chain read its last key off the REALM: every hop above it a proxy key, its root a name
// whose values include a proven realm proxy (`const g = globalThis; g.Map`, `g.self.Map`)? `cache` holds
// the answers of the walk asking, by default the alias graph's own once the census finalized it
// (`realmRoots`). A nested query can cut a cycle through a member, so only cache the full root query.
function readsOffRealm(programNode, aliases, chain, cache = ALIAS_SCOPE_FACTS.get(aliases)?.realmRoots ?? new Map(), seen = null) {
  const { root, keys } = memberChainKeys(chain, staticMemberKeyName);
  if (keys.slice(0, -1).some(part => !POSSIBLE_GLOBAL_OBJECTS.has(part))) return false;
  return queryRootValues(aliases, root, cache, seen ? null : 'realmProxy', (value, found) => {
    if (seen?.has(value)) return;
    if (value.type === 'Identifier'
      ? POSSIBLE_GLOBAL_OBJECTS.has(value.name) && REALM_CTOR_REFS.get(programNode)?.(value) === 'proven'
      : isMemberAccessNode(value) && POSSIBLE_GLOBAL_OBJECTS.has(staticMemberKeyName(value))
        && withinAliasWalkBudget(() => readsOffRealm(programNode, aliases, value, cache, (seen ?? new Set()).add(value)))) {
      found.set(true, true);
    }
  }).size > 0;
}

// A caller-paired parameter, assignment loop head or catch binds a value whose later reads stay native.
// So does a binding with more writes than the claims follow; the census still records every value.
// The census can follow its source without promising that the claim resolver substitutes
// the read. Plain aliases of that binding carry the same obligation, in their own scope.
function readsRetainedBinding(aliases, node, cache, seen = null) {
  // An unbound name cannot forward a pattern. Callers often repeat that terminal
  // constructor argument; do not unwrap it again while inspecting their binding.
  if (node?.name && !aliases.has(node.name)) return false;
  const value = peelReceiverSequenceTail(node);
  if (value?.type !== 'Identifier') return false;
  const scopes = aliasReferenceScopes(aliases, value);
  const key = aliasBindingKey(aliases, value.name, scopes);
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const visited = seen ?? new Set();
  if (visited.has(key)) return false;
  visited.add(key);
  const entries = aliasEntriesInScope(aliases, value.name, scopes);
  const updates = ALIAS_SCOPE_FACTS.get(aliases).updatedBindings?.get(key) ?? 0;
  const found = writesPastCeiling(updates ? { length: entries.length + updates } : entries)
    && writesPastCeiling({ length: entries.filter(entry => entry.target).length + updates })
    || entries.some(({ value: held, paired, at, target }) => held?.pattern
    ? paired || target && at?.type === 'ForOfStatement' || at?.type === 'CatchClause'
      || held.source?.type === 'AwaitExpression'
    : withinAliasWalkBudget(() => readsRetainedBinding(aliases, held, cache, visited)) ?? true);
  // The completed census is stable across reads. Only a root miss is conclusive
  // in a cyclic graph; a recursive positive is reusable as soon as it is found.
  // Exhausting the alias budget cannot prove that the read is served: retain its family.
  if (found || !seen) cache.set(key, found);
  return found;
}

// Does a read of `key` land on a static a local class only inherits? Before scoped
// claims rewrite proven reads, the census retains that static on the captured heritage.
function inheritedClassStatic(value, key) {
  const node = unwrapRuntimeExpr(value);
  return CLASS_NODE_TYPES.has(node?.type) && !!node.superClass && !classStaticSlotMember(node, key);
}

function hasScopedEntry(entries, name) {
  const prefix = `${ name }\0`;
  for (const item of entries) if (item.startsWith(prefix)) return true;
  return false;
}

function hasReachedGuarded(reached, guardedAliases, guardedKeys) {
  for (const item of reached) {
    if (item.includes('\0')) {
      if (guardedKeys.has(item)) return true;
    } else if (guardedAliases.has(item) && !hasScopedEntry(reached, item)) return true;
  }
  return false;
}

// the receivers whose constructor reads are HELD - read through a binding the pure flavor mints
// rather than resolved by name - so their entry has to carry the statics itself: a member chain
// whose root reaches a GUARDED alias, and one whose root SELECTS between a realm and something
// else (`(c ? realm() : opaque()).Map.groupBy`), where the identity guard reads the static off the
// entry it picks - held only for a read of one of the constructor's OWN statics (an intrinsic
// function property is on the narrow entry too), and never for a selection between pristine proxy
// surfaces alone, which collapses onto the root's own pure and reads by name (asked without an
// adapter: the census runs ahead of one, and a mutated slot deopts its read elsewhere). a
// DESTRUCTURE source stamps its slot's name straight into `heldInSlot`; a member receiver joins
// `kept`, the values the escape walk stamps beside the call-argument facts already collected there
// Opaque iteration adds possible families, separately from exact receiver values. A named static
// holds that family only in pure; an unknown key needs the whole family in both flavors, and files
// the name in `unnamedReadNames` too. Constructor rest requires the whole family in each flavor that
// has a constructor entry.
// eslint-disable-next-line max-statements -- resolve receiver and key facts together after the completed census
function collectHeldReceivers({
  programNode,
  memberReceivers,
  aliasInit,
  guardedAliases,
  guardedKeys,
  heldState,
  heldInSlot,
  selectionReads,
  globalOnly,
  unnamedReadNames,
  kept,
  hasOpaqueIteration,
  closedParameterHosts,
  referencesArguments,
  opaqueReads,
  restSources,
  restValues,
  propertyProbes,
  importedProbeOwner,
  keyNames,
  censusKey,
  isOptedOut,
}) {
  const opaqueFamilies = new WeakMap();
  const receiverFamilies = new WeakMap();
  // Pattern aliases need synthesized realm reads named despite their borrowed
  // source span. Whether that read is served is decided separately from its provenance.
  const syntheticReceiverFamilies = new WeakMap();
  const returnReads = new WeakMap();
  const retainedReads = new WeakMap();
  const retainedBindings = new Map();
  // Claims can stop before the census does. Global still owes the named static of
  // those possible receivers, without treating them as actual constructor escapes.
  let boundedReadCandidates;
  const ambiguousReads = new WeakMap();
  const syntheticAmbiguousReads = new WeakMap();
  const receiverRoots = new WeakMap();
  const selectingRealmRoots = new Map();
  // Candidate queries share the escape walk without publishing escape facts.
  // Iteration keys are provenance records; receiver keys are source callees. Calls to one
  // callee share its return graph, so neither that graph nor its completeness is scanned per use.
  function familiesFrom(value, callee = null, receiverOnly = false, key = callee ?? value, syntheticNames = false) {
    const memo = receiverOnly ? syntheticNames ? syntheticReceiverFamilies : receiverFamilies : opaqueFamilies;
    let facts = memo.get(key);
    if (!facts) {
      facts = { names: new Set(), callees: new Set() };
      memo.set(key, facts);
      stampEscapesFrom(programNode, value.opaqueSource ?? value, {
        ...facts,
        containers: new Set(),
        receiverOnly: !!callee || receiverOnly,
        strictMembers: receiverOnly,
        syntheticNames,
        state: { names: new Set(), roots: new Map(), slots: new Map() },
      });
      // Every forwarding call must be attributable, not just the outer single-return body.
      facts.enumerable = true;
      facts.exact = true;
      if (callee) for (const called of facts.callees) {
        let reads = returnReads.get(called);
        if (reads === undefined) {
          const candidates = [];
          // returns that read no parameter hand back the same values whatever the call passed, so
          // a parameter list alone does not make them opaque; one that reads a parameter is the
          // caller's to pair, and stays opaque here. ... and a return holding a MEMBER of the file's own
          // container (`const kept = K.g; () => kept`) names its constructor only to a container walk,
          // which a bare call's reader does not take: the name channel reads a realm nav alone
          const single = !returnsReadParameters(called, referencesArguments(called))
            && singleReturnBodyExpression(called.body, { preservesBody: true, returnSink: candidates });
          const exact = !!single && readValues(aliasInit, single, new Set())
            .every(held => !isMemberAccessNode(unwrapRuntimeExpr(held)) || isKnownGlobalName(escapeStampedName(held, censusKey)));
          reads = { exact, follows: exact || (candidates.length > 0 && candidates.length === calleeReturnValues(called).length) };
          returnReads.set(called, reads);
        }
        if (!reads.follows) facts.enumerable = false;
        if (!reads.exact) facts.exact = false;
      }
    }
    return facts;
  }
  // Every property probe of a binding reads the same possible constructors, even when
  // its key changes. Compute those families once for the binding's completed value set.
  function reflectedFamilies(values) {
    const answers = valueSetAnswers(values);
    if (answers.reflectedFamilies) return answers.reflectedFamilies;
    const names = new Set();
    for (const source of values) {
      if (isOptedOut?.(source)) continue;
      const slot = isMemberAccessNode(source) && source.computed && keyNames(source.property, 0, false);
      const selection = slot?.length === 1 ? receiverSlotRead(source.object, slot[0]) : source;
      const owners = familiesFrom(selection, null, true, selection, true).names;
      for (const name of owners.size ? owners : [importedProbeOwner(selection)]) {
        if (name && hasNarrowEntry(name)) names.add(name);
      }
    }
    answers.reflectedFamilies = names;
    return names;
  }
  const probeState = { names: new Set(), roots: heldState.roots, slots: new Map() };
  function probeFamilies(leaf, optedOut = isOptedOut?.(leaf)) {
    if (isMemberAccessNode(leaf)) {
      const keys = leaf.computed && keyNames(leaf.property, 0, false);
      const selection = keys?.length === 1 ? receiverSlotRead(leaf.object, keys[0]) : leaf;
      const { root, keys: members } = memberChainKeys(selection, member => member);
      const arms = flattenBranchingValueNodes([root], { andRightOnly: true });
      if (arms.length > 1 || arms[0] !== root) {
        return arms.flatMap(arm => {
          // Keep the original computed or private key and the position of its read.
          const branch = members.reduce((object, member) => ({ ...member, object }), arm);
          return [...probeFamilies(branch, optedOut || isOptedOut?.(arm))];
        });
      }
      const slot = chainSlotValues(aliasInit, selection, probeState, ALIAS_SCOPE_FACTS.get(aliasInit)?.receiverWrites, null, true);
      const local = reflectedFamilies(slot.values);
      // A disabled read can still observe a constructor stored by an enabled write.
      if (!slot.outside || optedOut) return local;
      return slot.reflectedOutside ??= new Set([
        ...local,
        ...reflectedFamilies(chainRootValues(aliasInit, leaf, new Set(), heldState.roots)),
      ]);
    }
    return reflectedFamilies(chainRootValues(aliasInit, leaf, new Set(), heldState.roots));
  }
  for (const [receiver, keyOrArgs, method] of propertyProbes) {
    // Computed method names can depend on writes that are only indexed at this point.
    const property = method ? keyOrArgs[objectMethods[censusKey({ node: method })]?.observesKeys] : keyOrArgs;
    if (method && !property) continue;
    const keys = property && keyNames(property, 0, false);
    if (keys && !keys.some(hasStaticDefinitionKey)) continue;
    for (const leaf of flattenBranchingValueNodes([receiver], { andRightOnly: true })) {
      for (const name of probeFamilies(peelReceiverSequenceTail(leaf))) {
        if (keys ? keys.some(key => hasOwnStaticDefinition(name, key)) : hasStaticDefinitions(name)) heldInSlot.add(name);
      }
    }
  }
  // The same provenance answers pure's retained-static obligation and global's per-key union.
  // Its private walk must not turn a speculative candidate query into an actual container escape.
  function iteratedFamilies(receiver, guardedRead = false) {
    // This callback also runs after pure rewrites; only the census loop below uses the index.
    const root = peelReceiverSequenceTail(runtimeChainRoot(receiver));
    // an effect prefix ahead of a member receiver runs where the read stands: the slot is its tail's
    const target = peelReceiverSequenceTail(receiver);
    const families = new Set();
    const slots = ESCAPE_CENSUS.get(programNode)?.iterationSlots;
    if (slots && isMemberAccessNode(target)) {
      const chain = memberChainKeys(target);
      if (chain.root?.type === 'Identifier') {
        const binding = aliasBindingKey(aliasInit, chain.root.name, aliasReferenceScopes(aliasInit, chain.root));
        const values = slots.get(binding)?.get(JSON.stringify(chain.keys));
        if (values) for (const value of values) {
          if (!value) continue;
          for (const name of familiesFrom(value).names) families.add(name);
        }
      }
    }
    const values = isMemberAccessNode(target)
      ? chainSlotValues(aliasInit, target, heldState, WRITTEN_SLOT_VALUES.get(programNode)).values
      : chainRootValues(aliasInit, root, new Set(), heldState.roots);
    for (const value of values) {
      // A member can project a local spread literal or the indexed read synthesized
      // for a destructuring assignment. A forwarded call result stays opaque here.
      const spread = value.iterated && (target?.type === 'Identifier' || value.directSpread);
      const source = value.opaqueSource ?? (spread ? value.openSource : null);
      if (source) {
        for (const name of familiesFrom(source).names) families.add(name);
      } else if (isMemberAccessNode(value) && borrowsReceiverSpan(value)) {
        const index = canonicalArrayIndex(memberKeyName(value));
        if (index === null) continue;
        for (const array of aliasedValues(aliasInit, value.object, new Set())) {
          if (array.type !== 'ArrayExpression' || array.elements.every(element => !(element?.type === 'SpreadElement'))) continue;
          const sources = new Set();
          possibleArrayElements(array.elements, index, false, sources);
          for (const item of sources) for (const name of familiesFrom(item).names) families.add(name);
        }
      }
    }
    // A named guard on this binding already handles its explicit constructors. Families
    // contributed only by the spread can still be read through the raw receiver.
    if (guardedRead && target?.type === 'Identifier') {
      for (const value of values) families.delete(escapeStampedName(value, censusKey));
    }
    return families;
  }
  // the families a static read pure cannot serve by NAME owes the entry it reads through. A local call
  // is not an escape: pure needs the returned namespace when it cannot resolve a retained static
  // read, and global uses per-key candidates unless the key itself is unknown - pure resolves one by
  // name where every callee return is one value, read through any alias, and by an identity guard
  // over the returned candidates only on a receiver it can guard. and a receiver that may hold more
  // than one value names no single constructor at all: pure reads its static RAW off whatever arrived,
  // and the constructor it may hold is one pure MINTED into that value's spelling, so each one whose
  // own static the read is keeps the entry that carries it - but a name some write reassigns, which
  // the identity guard its writes register serves on a bare-name receiver, the one spelling that
  // carries it. ONE value is served by name - unless a slot holds it through such a name, which the
  // read side does not trust, the read lands on an ACCESSOR (`readsAccessor`) the read side names
  // only by running the getter or on a static a class inherits (`inheritedClassStatic`), or the
  // pairing marked the read RAW (`rawReads`)
  // eslint-disable-next-line max-statements -- keep the serving verdict with its cache dimensions
  function holdUnresolvedReadFamilies({
    receiver,
    root,
    readKey,
    guardable,
    guardsIdentity,
    keyNamed = true,
    keepsCallRead = false,
    rawRead = false,
    globalRead = false,
    patternRead = false,
  }) {
    // the receiver's VALUE: an effect prefix ahead of it runs where the read stands and names nothing
    const target = peelReceiverSequenceTail(receiver);
    const member = isMemberAccessNode(target);
    const callValues = !member && (readKey === null || hasStaticDefinitionKey(readKey))
      ? chainRootValues(aliasInit, root, new Set(), heldState.roots) : [];
    // Root answers share a source array per binding; the read's guard and retained-call
    // obligations still differ. Cache each mode separately and replay into every sink.
    const mode = (guardable ? 1 : 0) | (keepsCallRead ? 2 : 0) | (patternRead ? 4 : 0);
    let modes = retainedReads.get(callValues);
    let answeredKeys = modes?.[mode];
    if (callValues.length && !answeredKeys?.has(readKey)) {
      if (!modes) retainedReads.set(callValues, modes = []);
      if (!answeredKeys) modes[mode] = answeredKeys = new Map();
      const names = new Set();
      answeredKeys.set(readKey, names);
      for (const value of callValues) {
        const call = unwrapRuntimeExpr(value);
        const callee = !PASSTHROUGH_CALL_VALUES.get(programNode)?.has(call) && CALL_CALLEES.get(programNode)?.get(call);
        if (!callee || callee.async || callee.generator) continue;
        const facts = familiesFrom(value, callee);
        if (readKey !== null && facts.enumerable && (facts.exact || guardable)
          && !keepsCallRead && !(patternRead && facts.names.size > 1)) continue;
        for (const name of facts.names) {
          if (readKey !== null && !hasOwnStaticDefinition(name, readKey)) continue;
          if (readKey === null) {
            globalOnly.add(name);
            unnamedReadNames.add(name);
          }
          names.add(name);
        }
      }
    }
    const answeredNames = answeredKeys?.get(readKey);
    if (answeredNames) for (const name of answeredNames) {
      heldInSlot.add(name);
      if (globalRead) globalOnly.add(name);
    }
    if (typeof readKey !== 'string' || !hasNarrowEntryStaticKey(readKey)) return;
    const retainedBinding = readsRetainedBinding(aliasInit, member ? root : target, retainedBindings);
    rawRead ||= retainedBinding;
    // the chains the read stands for (`readChains`), each walked as the slot it reads
    const chains = member ? readChains(aliasInit, target) : null;
    const slots = chains?.map(chain => chainSlotValues(aliasInit, chain, heldState, WRITTEN_SLOT_VALUES.get(programNode)));
    // The census follows the whole path to retain its possible families. A claim's shorter
    // walk cannot serve a read beyond its depth ceiling, even when that path has one value.
    rawRead ||= slots?.some(each => each.depth > STATIC_WALK_DEPTH);
    const slot = slots?.[0];
    const reached = !slots ? new Set() : slots.length > 1 ? new Set(slots.flatMap(each => [...each.reached])) : slot.reached;
    const values = !slots ? chainRootValues(aliasInit, root, reached, heldState.roots)
      : slots.length > 1 ? slots.flatMap(each => each.values) : slot.values;
    // A member off a proven realm names the global its key spells, even when the alias
    // graph also holds values for it. A retained static reads through the binding pure mints.
    const realm = member ? realmGlobalName(programNode, target) : null;
    if (realm) {
      if ((!keyNamed || rawRead) && hasNarrowEntry(realm) && hasOwnStaticDefinition(realm, readKey)) {
        heldInSlot.add(realm);
        if (globalRead) globalOnly.add(realm);
      }
      if (!values.length) return;
    }
    const reassigned = hasReachedGuarded(reached, guardedAliases, guardedKeys);
    // an OPEN union (`openSource`) serves a bare name through the identity guard its candidates
    // register, and nothing read off a member of it
    const { open, known } = knownValuesOf(values);
    // An alias itself can consume the last claim step, so retain global candidates
    // at the ceiling too. The pure serving decision below still uses its exact bound.
    const bounded = retainedBinding || slots?.some(each => each.depth >= STATIC_WALK_DEPTH)
      || (valueSetAnswers(values).atStaticCeiling ??= known.some(value => !value?.name && isMemberAccessNode(value)
        && chainSlotValues(aliasInit, value, heldState, WRITTEN_SLOT_VALUES.get(programNode)).depth >= STATIC_WALK_DEPTH));
    // ... and a member slot the file WRITES is one pure never names off the literal: the read side bails
    // there, whatever single value the census follows into it - a write the mutation census files for the
    // container it lands on included (`recordedSlotWrite`), the record the read side asks - and so is one a
    // hop may read OUTSIDE the file (`(c ? { C: Map } : Wrapper).C`): the value it lands on there is no value
    // the read side names, and one a container of the file holds no such slot in (`{}` beside `{ C: Map }`),
    // where the read side names nothing
    const rawSlot = member && (slots.some(each => each.outside || each.absent)
      || chains.some(chain => censusSlotWritten(programNode, aliasInit, chain) || recordedSlotWrite(programNode, aliasInit, chain)));
    const served = !rawRead && keyNamed && known.length === 1 && readsOneValue(known[0])
      && !inheritedClassStatic(known[0], readKey) && !reassigned
      && !rawSlot && !(member && open)
      && !readsAccessor(target) && !readsAccessor(known[0]);
    // ... and a reassigned NAME is served by the identity guard its host renders, over values that guard
    // can name: none where the host renders no guard (`in`, a slot default, a for-of head), and none for a
    // name holding something beside such a name (`const held = X ?? Object`), which the guard misses
    // A default-free pattern also guards the candidates of an unknown class key. A block,
    // an outside read or an explicit slot write cannot make that closed candidate promise.
    const guarded = !rawRead && keyNamed && guardsIdentity && !someReadsAccessor(known)
      && (reassigned && unwrapRuntimeExpr(target)?.type === 'Identifier'
        && standsForGuardedName(aliasInit, guardedKeys, unwrapRuntimeExpr(target))
        || patternRead && open && !rawSlot && values.every(value => !value.openSource || value.guardedRead));
    if (!known.length || !bounded && (served || guarded)) return;
    const syntheticNames = rawRead || reassigned;
    const answers = syntheticNames ? syntheticAmbiguousReads : ambiguousReads;
    let answered = answers.get(values);
    if (!answered) answers.set(values, answered = new Map());
    if (!answered.has(readKey)) {
      const names = new Set();
      answered.set(readKey, names);
      for (const value of known) {
        // a bare name IS the one it spells; any other value is asked what it may stand for
        const leaf = unwrapRuntimeExpr(value);
        // An alias initialized under opt-out carries the native constructor as well.
        if (isOptedOut?.(leaf) && realmGlobalName(programNode, leaf)) continue;
        for (const name of leaf?.type === 'Identifier' ? [leaf.name] : familiesFrom(value, null, true, value, syntheticNames).names) {
          if (hasNarrowEntry(name) && hasOwnStaticDefinition(name, readKey)) names.add(name);
        }
      }
    }
    const names = answered.get(readKey);
    if (bounded) {
      const previous = (boundedReadCandidates ??= new WeakMap()).get(target);
      // Several pattern keys can share one source node. Keep their candidate union
      // separate from the per-key held-name answers above.
      boundedReadCandidates.set(target, previous ? new Set([...previous, ...names]) : names);
    }
    if (served || guarded) return;
    // A receiver with one initializer can lose this obligation when its presence test folds.
    // Keep other reads of the same constructor in the unconditional set.
    if (selectionReads && !open && !rawRead && !reassigned && !bounded && keyNamed && receiver.type === 'Identifier') {
      const sources = aliasInit.get(receiver.name);
      const init = sources?.length === 1 && sources[0].value;
      if (selectionReads.inits.has(init) && known.length === 2 && names.size === 1
        && known.every(value => value.type === 'Identifier' && (value === init.consequent || value === init.alternate))
        && known.some(value => names.has(value.name))) {
        selectionReads.receivers.add(receiver);
        for (const name of names) selectionReads.names.add(name);
        return;
      }
    }
    for (const name of names) {
      heldInSlot.add(name);
      if (globalRead) globalOnly.add(name);
      if (open) unnamedReadNames.add(name);
    }
  }
  // Follow member reads while each slot has a single known value. A call returning a selection
  // can still depend on an argument whose value is known only to the caller.
  function readsOneValue(value) {
    const seen = new Set();
    let read = unwrapRuntimeExpr(value);
    for (;;) {
      if (isCallShape(read)) {
        const callee = CALL_CALLEES.get(programNode)?.get(read);
        // A member holding a call result can serve a direct parameter return. A
        // selection involving a parameter still reads the property of the chosen value.
        const result = callee && singleReturnBodyExpression(callee.body, { preservesBody: true });
        return !result || !getFallbackBranchSlots(result) || !returnsReadParameters(callee, referencesArguments(callee));
      }
      if (!isMemberAccessNode(read) || seen.has(read) || isKnownGlobalName(escapeStampedName(read, censusKey))) return true;
      seen.add(read);
      if (readsAccessor(read) || readsRetainedBinding(aliasInit, runtimeChainRoot(read, receiverRoots), retainedBindings)) return false;
      const { values, outside, depth } = chainSlotValues(aliasInit, read, heldState, WRITTEN_SLOT_VALUES.get(programNode));
      if (outside || depth > STATIC_WALK_DEPTH || values.length !== 1) return false;
      // A return projection can point inside a factory. A name belonging to that factory
      // is unavailable where the caller reads the slot.
      if (borrowsReceiverSpan(read) && (read.object.type === 'ObjectExpression' || read.object.type === 'ArrayExpression')) {
        const held = containerSlotValues(read.object, staticMemberKeyName(read));
        if (held.some(slot => slot?.type === 'Identifier' && !realmGlobalName(programNode, slot))) return false;
      }
      read = unwrapRuntimeExpr(values[0]);
    }
  }
  // does a member read land on a GETTER of a container this census indexes, one whose body runs
  // something beside its return - the read side names a pure one by name? a getter read inside that
  // body is such work too, asked of this same census: the scoped receiver walk asks it of the scope,
  // and the two must agree or the entry this picks and the claim that walk leaves split. a read
  // re-entering an accessor under question answers yes - that getter recurses at runtime too
  function readsAccessor(node) {
    const seen = new Set();
    function runsWork(candidate) {
      const read = unwrapRuntimeExpr(candidate);
      const key = isMemberAccessNode(read) ? staticMemberKeyName(read) : null;
      if (key === null) return false;
      if (seen.has(read)) return true;
      seen.add(read);
      const bodyReads = { adapter: { readRunsAccessor: ({ node: inner }) => runsWork(inner) } };
      const owner = unwrapRuntimeExpr(read.object);
      const owners = isMemberAccessNode(owner)
        ? chainSlotValues(aliasInit, owner, heldState, WRITTEN_SLOT_VALUES.get(programNode)).values
        : chainRootValues(aliasInit, owner, new Set(), heldState.roots);
      return censusContainersOf(owners).some(container => {
        const member = container.type === 'ObjectExpression'
          ? objectLiteralSlotMember(container, key, 'get') : classStaticSlotMember(container, key);
        return member?.kind === 'get' && !pureReturnBodyValue((member.value ?? member).body, bodyReads);
      });
    }
    return runsWork(node);
  }
  // does any of `values` read an accessor (`readsAccessor`)? kept per value set (`VALUE_SET_ANSWERS`)
  function someReadsAccessor(values) {
    const answers = valueSetAnswers(values);
    answers.readsAccessor ??= values.some(readsAccessor);
    return answers.readsAccessor;
  }
  // Candidate-only queries remain safe when writes prevent the complete escape proof. Pure
  // tests constructor identity at the read; a candidate never substitutes a user receiver directly.
  for (const [member, names] of opaqueReads) if (names === null) {
    const source = unwrapRuntimeExpr(member.object);
    const key = source?.type === 'Identifier' ? chainRootValues(aliasInit, source, new Set(), heldState.roots)
      : isMemberAccessNode(source) ? chainSlotValues(aliasInit, source, heldState, WRITTEN_SLOT_VALUES.get(programNode)).values : source;
    opaqueReads.set(member, familiesFrom(source, null, false, key).names);
  }
  // Bounded reads, closed local calls and opaque selections publish the same candidate facts as iteration.
  // Global can cover a named static without treating its receiver as handed out.
  CENSUS_STATIC_RECEIVERS.set(programNode, (receiver, includeLocal = false) => {
    if (!receiver) return [];
    const candidates = opaqueReads.get(unwrapRuntimeExpr(receiver));
    if (!includeLocal) {
      const names = hasOpaqueIteration ? iteratedFamilies(receiver) : [];
      return candidates ? new Set([...names, ...candidates]) : names;
    }
    const bounded = boundedReadCandidates?.get(peelReceiverSequenceTail(receiver));
    const root = peelReceiverSequenceTail(runtimeChainRoot(receiver));
    const target = peelReceiverSequenceTail(receiver);
    const values = chainRootValues(aliasInit, root, new Set(), heldState.roots);
    // a local CALL is what the root holds - and a call handing an argument straight back is read as
    // that argument, so the call is asked of the root's own alias answer as well - or what the SLOT
    // a member receiver reads holds (`[f()][0]`), where no write reaches it: a written slot is the
    // read side's, which weighs the write against the call the literal spelled
    function localCall(value) {
      return CALL_CALLEES.get(programNode)?.has(unwrapRuntimeExpr(value));
    }
    // ... asked of the root's whole value set once (`VALUE_SET_ANSWERS`)
    function rootHoldsLocalCall() {
      const answers = valueSetAnswers(values);
      answers.localCall ??= values.some(localCall) || aliasedValues(aliasInit, root, new Set()).some(localCall);
      return answers.localCall;
    }
    const local = aliasReferenceScopes(aliasInit, root)?.some(scope => closedParameterHosts.has(scope))
      || rootHoldsLocalCall()
      || (isMemberAccessNode(target) && !censusSlotWritten(programNode, aliasInit, target)
        && chainSlotValues(aliasInit, target, heldState, WRITTEN_SLOT_VALUES.get(programNode)).values.some(localCall));
    // Identifier reads of one binding share its source array; member paths keep their own answer.
    const key = unwrapRuntimeExpr(receiver)?.type === 'Identifier' ? values : receiver;
    const iteration = hasOpaqueIteration ? iteratedFamilies(receiver) : [];
    const localNames = local ? familiesFrom(receiver, null, true, key).names : null;
    return localNames || candidates || bounded
      ? new Set([...iteration, ...localNames ?? [], ...candidates ?? [], ...bounded ?? []]) : iteration;
  });
  // Constructor rest needs the whole family in each supported flavor. Resolve that obligation
  // before any rewrite so all references to the same constructor use one family entry. a rest over
  // a CONTAINER copies its members into a fresh one no read follows, so what they hold owes the same
  const restNames = new Set();
  const restState = { names: new Set(), roots: new Map(), slots: new Map() };
  for (const source of restSources) stampEscapesFrom(programNode, source, {
    names: restNames,
    state: restState,
    containers: new Set(),
    receiverOnly: true,
    strictMembers: true,
    syntheticNames: true,
  });
  // (its own walk state: the receiver walk above marks a name answered without descending into it)
  const copiedState = { names: new Set(), roots: new Map(), slots: new Map() };
  for (const { pattern, rhs, from } of restValues) {
    // Project object rest onto each arm of a small selection. For a deep one,
    // keep the whole source as escaping. Array rest always consumes an iterator.
    const sources = pattern.type === 'ObjectPattern'
      ? readValues(aliasInit, rhs, new Set(), MAX_REST_SOURCE_STEPS)
      : aliasedValues(aliasInit, rhs, new Set());
    for (const source of sources) {
      for (const value of restCopiedValues(source, pattern, from)) stampEscapesFrom(programNode, value, {
        names: restNames,
        state: copiedState,
        containers: new Set(),
        strictMembers: true,
        syntheticNames: true,
      });
    }
  }
  for (const name of restNames) {
    if (hasConstructorEntry(name)) heldInSlot.add(name);
    if (hasConstructorEntry(name, 'global')) globalOnly.add(name);
  }
  // the keys a read may spell: its own, or each name its computed key folds to (`keyNames`); a key that
  // folds to none stays unknown
  function readKeysOf(spelledKey, member) {
    if (spelledKey !== null || !member?.computed) return [spelledKey];
    return keyNames(member.property) ?? [null];
  }
  for (const [
    receiver,
    slot,
    spelledKey,
    opaqueOnly,
    guardable,
    guardsIdentity,
    member,
    keepsCallRead,
    rawRead,
    read,
    positional,
    defaultKey,
    globalRead = false,
  ] of memberReceivers) {
    // A disabled receiver still reading the native realm does not consume our constructor.
    // A retained pattern property can read a receiver substituted outside that property instead.
    const optedOut = !!isOptedOut?.(read ?? member ?? slot)
      && !(isOptedOut(receiver) && realmGlobalName(programNode, receiver));
    // A default behind an opaque key stays native. Fold the key after all bindings
    // are known, so a constant-key alias does not needlessly widen its constructor.
    const rawDefault = defaultKey && censusKey({ node: defaultKey }) === null;
    const readKeys = readKeysOf(spelledKey, member);
    const readKey = readKeys.length === 1 ? readKeys.at(0) : null;
    // the alias question asks what the root's VALUE names: for a sequence that is its tail
    // (`(0, realm).Map` reads through `realm`); the prefix is the emitters' to place
    const root = peelReceiverSequenceTail(runtimeChainRoot(receiver, receiverRoots));
    // Positional static reads stay on the substituted receiver after wrapper synthesis is removed.
    for (const key of readKeys) {
      holdUnresolvedReadFamilies({
        receiver,
        root,
        readKey: key,
        guardable,
        guardsIdentity: guardsIdentity && !optedOut,
        keyNamed: readKeys.length === 1,
        keepsCallRead,
        rawRead: rawRead || optedOut || positional || rawDefault,
        globalRead: globalRead && !optedOut,
        patternRead: !member,
      });
    }
    if (opaqueOnly && !hasOpaqueIteration) continue;
    let selectingRealm = typeof readKey === 'string' && hasOwnStaticDefinition(escapeStampedName(receiver, censusKey), readKey);
    if (selectingRealm) {
      // Selection belongs to the binding's completed source graph, not each of its reads.
      const key = root?.type === 'Identifier' ? aliasBindingKey(aliasInit, root.name, aliasReferenceScopes(aliasInit, root)) : root;
      if (!selectingRealmRoots.has(key)) selectingRealmRoots.set(
        key,
        aliasedValues(aliasInit, root, new Set()).some(value => getFallbackBranchSlots(peelFallbackReceiver(value))
          && !allProxySelectingInit(value, { adapter: null, injectorState: null, allowEffectfulTest: true })),
      );
      selectingRealm = selectingRealmRoots.get(key);
    }
    if (!selectingRealm) {
      const reached = new Set();
      // An opaque iteration can leave a static read on the substituted constructor. Only that
      // static's family is held; an intrinsic property or an unused head needs no namespace.
      const guardedRead = guardsIdentity && !optedOut && !rawRead && !rawDefault && !positional && readKey !== null;
      const iterated = hasOpaqueIteration && (readKey === null || hasStaticDefinitionKey(readKey))
        ? iteratedFamilies(receiver, guardedRead) : [];
      for (const name of iterated) {
        if (readKey === null) {
          globalOnly.add(name);
          unnamedReadNames.add(name);
          heldInSlot.add(name);
        } else if (hasOwnStaticDefinition(name, readKey)) {
          heldInSlot.add(name);
          if (globalRead && !optedOut) globalOnly.add(name);
        }
      }
      if (opaqueOnly) continue;
      const sources = chainRootValues(aliasInit, root, reached, heldState.roots);
      // A read before its alias initializer can require the same realm guard as a conditional
      // write, including a closure declared before a hoisted var receives the realm.
      if (!hasReachedGuarded(reached, guardedAliases, guardedKeys)
        && !provablyPrecedes(root, latestValueOf(sources))) continue;
    }
    if (slot) heldInSlot.add(escapeStampedName(slot, censusKey));
    else kept.add(receiver);
  }
}

// The resolution state shared by one census or an independent held-name channel.
// The call site explains why its slot memo keys by name rather than synthesized node identity.
function escapeWalkStateFor(census) {
  let state = ESCAPE_WALK_STATE.get(census);
  if (!state) ESCAPE_WALK_STATE.set(census, state = { names: new Set(), roots: new Map(), slots: new Map() });
  return state;
}

// the channel naming what a read the claims do not name may land on (`readsUnnamedStatic`) for a walk whose
// values are escapes too: it walks the file's escape state with visited marks of its own and names by the
// escape half's rule, a synthesized read included, into the escape half's sets as well - so the escape walk
// run after it steps past what it met. null where the file keeps no escape census
function unnamedReadChannel(programNode, readNames) {
  const census = ESCAPE_CENSUS.get(programNode);
  if (!census || !readNames) return null;
  return {
    names: readNames,
    globalOnly: readNames,
    syntheticNames: true,
    state: escapeWalkStateFor(census),
    visit: { names: new Set(), expanded: new WeakSet() },
    escapes: { names: ESCAPED_CTOR_NAMES.get(programNode), globalOnly: GLOBAL_ONLY_CTOR_NAMES.get(programNode) },
  };
}

// Stamp every constructor reference a value hands out, following its alias hops. Both reducers
// enter here after the walk, so the completed graph answers the same whichever runs first.
// eslint-disable-next-line max-statements -- one worklist owns alias, member and container expansion
function stampEscapesFrom(programNode, node, sideChannel = null) {
  const census = ESCAPE_CENSUS.get(programNode);
  if (!census) return;
  // Entry choice is file-wide. A side channel keeps its names and visited marks separate,
  // so a speculative receiver query cannot turn those candidates into actual escapes.
  const ctorNames = sideChannel?.names ?? ESCAPED_CTOR_NAMES.get(programNode);
  // a side channel answers ONE flavor and carries no additional global-only half unless it brings
  // one: otherwise only proven realm values enter its own set
  const globalOnlyNames = sideChannel ? sideChannel.globalOnly ?? null : GLOBAL_ONLY_CTOR_NAMES.get(programNode);
  const aliases = CTOR_ALIAS_INITS.get(programNode);
  const { censusKey } = ALIAS_SCOPE_FACTS.get(aliases) ?? {};
  // the walk feeds its own output back into the same generator, and that generator SYNTHESIZES the
  // member a destructure slot pairs with - a fresh node every pass, which identity dedup can never
  // fold. So the state is keyed by what a read NAMES (the root's position plus the key path) and it
  // is shared across every escape of one file: without sharing, one root is re-derived per slot,
  // which a minified bundle turns into hours
  const state = sideChannel?.state ?? escapeWalkStateFor(census);
  // ... while a channel walking that shared state for a set of its own keeps its VISITED marks apart (`visit`):
  // a binding another walk of the file met first still names into its set. one naming into the escape half's
  // sets as well (`escapes`) marks that half's visits too, so the escape walk after it steps past them
  const visit = sideChannel?.visit ?? state;
  const escapes = sideChannel?.escapes ?? null;
  const handedClasses = !sideChannel || escapes ? census.handedClasses : null;
  // true the first time this walk meets a group of written values, marked met for the escape half too
  function firstVisit(group) {
    if (visit.writes?.has(group)) return false;
    (visit.writes ??= new Set()).add(group);
    if (escapes) (state.writes ??= new Set()).add(group);
    return true;
  }
  const written = WRITTEN_SLOT_VALUES.get(programNode);
  const passthrough = PASSTHROUGH_CALL_VALUES.get(programNode);
  const callCallees = CALL_CALLEES.get(programNode);
  const work = [node];
  // a callee hands out the same returns every time the walk reaches it, and a call graph reaches one
  // helper from many places - re-expanding it re-walks the whole body and pushes the same nodes back
  // in, which on a vendor module ran the ceiling below to its end and cost a minute a file. the
  // callee is a SOURCE node, so identity folds it: the synthesized members this walk feeds itself
  // are the reason the state above is keyed by NAME instead, and they never come through here
  const expanded = new Set();
  // One source value can occur in many written/alias answers. Its dispatch is identical
  // within this walk; synthesized member reads still use the slot-key memo below.
  const visited = new Set();
  // a ceiling under a walk that cannot converge: the census is an over-approximation already, so a
  // truncated answer is honest where a throw on user code is not - and a work list still standing
  // when the ceiling runs out is what the tail below counts, since a BACKSTOP carrying load is the
  // first sign an analysis stopped converging. The measured worst case over a
  // real corpus is 26713 steps, which this clears by a factor of 37
  let steps = 0;
  while (work.length && ++steps <= ESCAPE_WALK_STEPS) {
    // Iteration provenance is a source expression too, including a call returning the iterable.
    // Unwrap it before the ordinary call/alias dispatch so both paths follow the same returns.
    const pending = work.pop();
    if (visited.has(pending)) continue;
    visited.add(pending);
    const selection = pending?.iterated && !pending.projected ? pending.openSource : null;
    const popped = peelPassthroughCalls(pending?.opaqueSource ?? selection ?? pending, passthrough);
    const stands = callCallees?.get(unwrapRuntimeExpr(popped));
    let leaf;
    if (stands) pushCalleeReturns(work, expanded, stands, sideChannel, unwrapRuntimeExpr(popped));
    else leaf = stampEscapingLeaves(popped, work, sideChannel?.receiverOnly, sideChannel?.ownStatics, handedClasses);
    if (!leaf) continue;
    if (!isMemberAccessNode(leaf)) {
      const names = sideChannel?.containers ?? ESCAPED_CONTAINER_NAMES.get(programNode);
      const classifyRealm = REALM_CTOR_REFS.get(programNode);
      const { name } = leaf;
      // the CONTAINER half indexes what this FILE bound, so every leaf counts there. the ctor half
      // answers for the value the REALM holds under that name, and a leaf resolving to a binding of
      // this file's own is not it - a shadow hands out the local, whatever the spelling suggests
      names?.add(name);
      // the walk resolves the name in the leaf's OWN scope chain: two scopes may hold one name, and
      // an answer taken by spelling alone stands for whichever leaf arrived first
      const scopes = aliasReferenceScopes(aliases, leaf);
      // a MAYBE leaf is a binding this census cannot enumerate - unless it can: a slot with a value
      // the file itself spells (a parameter DEFAULT, a for-x head over a literal list) is one the
      // pure pass substitutes its minted binding into, so what escapes there IS that binding and the
      // family is owed. with no such value the binding holds whatever a caller supplies, which the
      // minted binding never is - only the flavor patching the one global slot is owed then
      // Opaque provenance is not such a value: following its source below discovers any actual
      // substituted constructor without mistaking the head's own spelling for it.
      const realm = classifyRealm ? classifyRealm(leaf) : 'proven';
      const substituted = realm === 'maybe' && aliasEntriesInScope(aliases, name, scopes)
        .some(({ value }) => !value?.opaqueSource);
      if (realm === 'proven' || substituted) {
        ctorNames.add(name);
        escapes?.names.add(name);
      } else if (realm === 'maybe') {
        globalOnlyNames?.add(name);
        escapes?.globalOnly.add(name);
      }
      const bindingKey = aliasBindingKey(aliases, name, scopes);
      if (visit.names.has(bindingKey)) continue;
      visit.names.add(bindingKey);
      if (escapes) state.names.add(bindingKey);
      const slots = new Set();
      work.push(...storedValues(aliases, name, new Set(), slots, scopes));
      // A whole-container escape exposes its later slot writes as well as its initializer - the
      // ones spelled through any name of its alias class (`drawAliasClasses`) too, and the ones a class
      // lands under one of those names through a member path. Following them here keeps a local alias or
      // wrapper from becoming an escape by itself. the index is by NAME, so one name's writes join the
      // walk once, however many of its bindings the walk reaches
      for (const alias of aliasWriteNames(written, bindingKey, name)) for (const writes of writtenRecordsUnder(written, alias)) {
        if (!firstVisit(writes)) continue;
        for (const values of writes.values()) work.push(...values);
      }
      for (const slot of slots) {
        const slotName = escapeStampedName(slot, censusKey);
        if (slotName !== null) {
          ctorNames.add(slotName);
          escapes?.names.add(slotName);
        }
      }
    } else {
      // a chain is followed by what it NAMES, not by node identity: two reads of the same slot are one
      // question, and the synthesized read a destructure slot pairs with is a new node each pass
      const chain = leaf,
            answer = chainSlotValues(
              aliases,
              chain,
              state,
              sideChannel?.strictMembers ? ALIAS_SCOPE_FACTS.get(aliases)?.receiverWrites : written,
              null,
              !!sideChannel?.strictMembers,
            );
      if (visit.expanded ? visit.expanded.has(answer) : answer.expanded) continue;
      visit.expanded?.add(answer);
      if (!visit.expanded || escapes) answer.expanded = true;
      const { outside, values } = answer;
      // ... and a read with a receiver outside the containers this file can index hands out a
      // value written outside it - the proxy-global surface above all (`globalThis.Map`, and the same object
      // reached through an alias, an IIFE, a container slot or a proxy hop). the escaping
      // reference is then the MEMBER itself, which is where the claim stands.
      // a SYNTHESIZED read (the member a destructure slot pairs with) borrows its receiver's span,
      // so its position names the RECEIVER - a reference that may well stand in a tracked position,
      // and treating it as an independent source read would attribute the wrong name
      const ownPosition = nodePositionKey(chain) !== null && !borrowsReceiverSpan(chain);
      // A retained pure binding must cover its outside alternative too: a guarded union of a
      // custom namespace and the realm can still yield the realm's constructor. Global usage has
      // no minted guard result and keeps the ordinary escape answer for a locally replaced slot.
      const namedRealm = !sideChannel?.strictMembers || outside && readsOffRealm(programNode, aliases, chain, state.roots);
      // ... while a synthesized read still NAMES what it reads where the walk answers a hand-out or a hold - the
      // value a pattern leaf's member target stores (`({ Map: sink.y } = globalThis)`) leaves or stays as a member
      // store's does - and where a candidate-only receiver query asks for it; the borrowed span is no independent source read
      if (namedRealm && outside && (!sideChannel || sideChannel.syntheticNames || ownPosition)) {
        const chainName = escapeStampedName(chain, censusKey);
        if (chainName !== null) {
          ctorNames.add(chainName);
          escapes?.names.add(chainName);
        }
      }
      work.push(...values);
      // ... and the container the path holds leaves with what was written into it (`writtenGroupsUnder`),
      // through any name of the root's alias class - a receiver query reads the slot's own values alone
      const { root, keys } = memberChainKeys(chain, staticMemberKeyName);
      const groups = root?.type === 'Identifier' && !sideChannel?.receiverOnly && !sideChannel?.strictMembers
        ? aliasWriteNames(written, aliasBindingKey(aliases, root.name, aliasReferenceScopes(aliases, root)), root.name)
          .flatMap(owner => writtenGroupsUnder(written, owner, slotPathKeys(keys)))
        : [];
      for (const group of groups) if (firstVisit(group)) work.push(...group);
    }
  }
  if (work.length) censusTruncations++;
}

// a name's entries keyed by the scope that binds them, beside the ones bound elsewhere, each list
// in recording order. the census APPENDS entries while it records and asks only afterwards, so the
// index is rebuilt exactly when the array grew. it is what keeps the two asks below linear in the
// scope chain: a file whose functions all spell a local alike records one entry per function under
// that name, and a per-entry scan of the chain made every read of it walk every namesake. what the
// references under one owner reach is kept beside it (`inScope`): every read of the name asks it, and
// a name written as often as it is read merged all its entries per read
const ENTRY_OWNERS = new WeakMap();
function entryOwnerIndex(entries) {
  let index = ENTRY_OWNERS.get(entries);
  if (index?.length === entries.length) return index;
  const byOwner = new Map();
  const unowned = [];
  entries.forEach((entry, ordinal) => {
    // A write resolves only after the walk has collected every declaration, including hoisted
    // and valueless ones. Its target's evaluation region can differ from the surrounding body.
    const scopes = entry.target && aliasReferenceScopes(entry.aliases, entry.target);
    let { at } = entry;
    if (entry.target) at = scopes ? ALIAS_SCOPE_FACTS.get(entry.aliases).declarations.resolve(entry.target.name, scopes) : undefined;
    // `null` owns a file-level var binding; only an unknown owner may reach every scope.
    if (at === undefined) unowned.push([ordinal, entry]);
    else if (byOwner.has(at)) byOwner.get(at).push([ordinal, entry]);
    else byOwner.set(at, [[ordinal, entry]]);
  });
  ENTRY_OWNERS.set(entries, index = { length: entries.length, byOwner, unowned, inScope: new Map() });
  return index;
}

// The innermost recorded owner reached by this scope chain. Parser positions cannot identify
// an owner: a preceding transform may create distinct scopes with missing or copied spans.
function innermostBindingScope(entries, scopes) {
  if (!scopes || !entries) return null;
  const { byOwner } = entryOwnerIndex(entries);
  for (let depth = scopes.length - 1; depth >= 0; depth--) if (byOwner.has(scopes[depth])) return scopes[depth];
  return null;
}

// which of a name's recorded values a reference standing under `scopes` can actually reach: the
// INNERMOST binding of that name the chain reaches owns the name there, so a shadow's values are
// the only ones a leaf inside it sees and the outer binding's are the only ones a leaf outside it
// does. an entry with no known binding scope belongs to whatever resolves it, and a leaf whose
// scope chain this census never recorded rules nothing out -
// both keep every value, which is the widening side the census owes. A recorded chain reaching
// none of the declarations cannot read a namesake in another function. the two lists merge back
// into recording order, the order a plain filter over the entries kept. a caller that resolved the
// binding through the declarations can pass it as `owner`; otherwise the declaration index owns
// that lookup. Entry owners alone cannot see a shadow with no recorded value, such as a parameter
function aliasEntriesInScope(aliases, name, scopes, owner) {
  const entries = aliases?.get(name);
  if (!entries?.length || !scopes) return entries ?? [];
  const declarations = ALIAS_SCOPE_FACTS.get(aliases)?.declarations;
  if (owner === undefined) owner = declarations ? declarations.resolve(name, scopes) : innermostBindingScope(entries, scopes);
  const { byOwner, unowned, inScope } = entryOwnerIndex(entries);
  let merged = inScope.get(owner);
  if (merged) return merged;
  const owned = byOwner.get(owner) ?? [];
  inScope.set(owner, merged = []);
  for (let i = 0, j = 0; i < unowned.length || j < owned.length;) {
    merged.push(j >= owned.length || (i < unowned.length && unowned[i][0] < owned[j][0]) ? unowned[i++][1] : owned[j++][1]);
  }
  return merged;
}

function ownerParamNames(owner, cache) {
  if (!owner?.params?.length) return null;
  let names = cache.get(owner);
  if (!names) {
    names = new Set();
    for (const param of owner.params) {
      walkPatternIdentifiers(param?.type === 'TSParameterProperty' ? param.parameter : param, id => names.add(id.name));
    }
    cache.set(owner, names);
  }
  return names;
}

// Defaults and definition-time keys cannot read declarations in their owner's body. A namesake
// parameter keeps the conservative union: these frames do not separate it from body declarations.
function aliasReferenceScopes(aliases, node) {
  const facts = ALIAS_SCOPE_FACTS.get(aliases);
  const scopes = facts?.referenceScopes.get(node) ?? null;
  const owners = facts?.outerEvaluatedOwners.get(node);
  if (!scopes || !owners) return scopes;
  const defOwners = facts.definitionTimeOwners?.get(node);
  const cache = facts.ownerParamNames ??= new WeakMap();
  for (const owner of owners) {
    if (!defOwners?.has(owner) && ownerParamNames(owner, cache)?.has(node.name)) return null;
  }
  return scopes.filter(scope => !owners.has(scope));
}

// Unknown scope keeps the broad answer separate from a recorded scope reaching no declaration.
// Stored values, roots, slots and cycle detection must all name the same binding. the binding is the
// one the nearest DECLARATION makes - a parameter records no value, so the entry owners alone name
// no binding for it, and namesake parameters of two functions would share one key
function aliasBindingKey(aliases, name, scopes) {
  if (!scopes) return name;
  const facts = ALIAS_SCOPE_FACTS.get(aliases);
  let keys = facts.bindingKeys?.get(scopes);
  const known = keys?.get(name);
  if (known !== undefined) return known;
  const owner = facts.declarations ? facts.declarations.resolve(name, scopes) : innermostBindingScope(aliases?.get(name), scopes);
  const key = `${ name }\0${ scopeId(facts.scopeIds, owner) }`;
  if (facts.bindingKeys) {
    if (!keys) facts.bindingKeys.set(scopes, keys = new Map());
    keys.set(name, key);
  }
  return key;
}

// the pure entry a call through a bound name reaches (`pureEntryOf`), per alias graph and binding
const PURE_ENTRY_BY_BINDING = new WeakMap();

// the answers a census keeps per VALUE SET, the array a binding's values resolve to (`chainRootValues` keeps one per
// binding): every read of the binding asks them of the same set, and each read asking again went quadratic in the
// values the binding holds. a set belongs to one census, so its answers die with it
const VALUE_SET_ANSWERS = new WeakMap();
function valueSetAnswers(values) {
  let answers = VALUE_SET_ANSWERS.get(values);
  if (!answers) VALUE_SET_ANSWERS.set(values, answers = {});
  return answers;
}

// whether a value set holds an open union's member (`openSource`), and the values beside them
function knownValuesOf(values) {
  const answers = valueSetAnswers(values);
  if (answers.open === undefined) {
    answers.open = values.some(value => value.openSource);
    answers.known = answers.open ? values.filter(value => !value.openSource) : values;
  }
  return answers;
}

// the value of a set that starts last in the source, or null where none has a position: a read precedes some value
// of the set (`provablyPrecedes`) exactly when it precedes this one
function latestValueOf(values) {
  const answers = valueSetAnswers(values);
  if (answers.latest === undefined) {
    answers.latest = null;
    for (const value of values) {
      if (typeof value?.start === 'number' && !(answers.latest?.start >= value.start)) answers.latest = value;
    }
  }
  return answers.latest;
}

// every value this file stored into a NAME: the declarator init, a plain-identifier write, and the
// slot a destructure paired the binding with - that last one read by the canonical pattern reader
// against whatever container its source names
// what a NAME stores, held per name for the walk's own hot ask. the answer is a property of the
// binding in the alias graph, and the graph is a per-program record - so the memo hangs off it. the
// `seen` a hit did NOT consult is the approximation this shares with `chainRootValues`, which keys
// its expansion the same way: what a hit replays is only the names the cached expansion itself
// visited, kept as the insertion-ordered TAIL of the set rather than a copy of the whole thing -
// copying it is what made the same memo cost more than it saved when it was tried over the slot
// level. SLOT asks stay uncached because they carry an accumulator
const STORED_VALUES = new WeakMap();
function storedValues(aliases, name, seen, slots = null, scopes = null, stop = null) {
  if (slots || stop || !aliases) return computeStoredValues(aliases, name, seen, slots, scopes, undefined, null, stop);
  let byName = STORED_VALUES.get(aliases);
  if (!byName) STORED_VALUES.set(aliases, byName = new Map());
  const key = aliasBindingKey(aliases, name, scopes);
  const memo = byName.get(key);
  if (memo) {
    for (const visited of memo.added) seen.add(visited);
    return memo.values;
  }
  const before = seen.size;
  const values = computeStoredValues(aliases, name, seen, null, scopes);
  const added = [];
  let index = 0;
  for (const visited of seen) if (index++ >= before) added.push(visited);
  byName.set(key, { values, added });
  return values;
}

function computeStoredValues(
  aliases,
  name,
  seen,
  slots,
  scopes,
  entries = aliasEntriesInScope(aliases, name, scopes),
  readSites = null,
  stop = null,
) {
  const out = [];
  // what a source the pairer cannot index expands to (`pairedSources`), once for the value and the
  // slot walk alike: `seen` answers each name once, so a second expansion would read another graph
  const expansions = new Map();
  // ... and whether one of those sources holds no slot (`isSlotlessValue`): the pattern binds no slot of
  // it, and where it does not throw there the binding takes a value of the same kind
  let pairsSlotless = false;
  function expandedSources(value) {
    if (!expansions.has(value)) {
      const sources = pairedSources(aliases, value, seen, stop);
      pairsSlotless ||= (sources ?? [{ source: value }]).some(item => isSlotlessValue(unwrapRuntimeExpr(item.source)));
      expansions.set(value, sources);
    }
    return expansions.get(value);
  }
  // ... and the census reads every key it pairs by its own canon (`censusResolveKey`), as the claims read it
  const censusKey = ALIAS_SCOPE_FACTS.get(aliases)?.censusKey ?? null;
  const ctx = { preservesBody: true, readsThrough: true, pairedSources: expandedSources, resolveKey: censusKey, readSites };
  // the graph is a per-program record: a program this census never walked stores none
  for (const { value: entry } of entries) {
    if (entry.type || entry.opaqueSource) out.push(entry);
    else for (const source of aliasedValues(aliases, entry.source, seen, stop)) {
      if (source.opaqueSource || stop?.(source)) {
        out.push(source);
        continue;
      }
      // a CLASS source pairs like the two literal shapes - its own statics are the slots a pattern
      // selects, and the pairer reads them through the shared descent. handing the container out
      // WHOLE instead read every constructor under it as escaped, where the member spelling of the
      // very same read (`R.Slot.groupBy`) resolved the slot and stayed narrow
      // The census follows values without consuming their getter bodies or effects.
      const spreadSources = ctx.spreadSources ??= new Set();
      spreadSources.clear();
      out.push(...patternSlotValues(entry.pattern, source, name, ctx));
      // The spread and following elements can supply a shifted slot. A fixed prefix
      // cannot. Keep the whole source when the pairer cannot enumerate the slot.
      if (spreadSources.size || patternSlotSpreadShifted(entry.pattern, source, name, ctx)) {
        const directSpread = source.type === 'ArrayExpression' || source.type === 'ObjectExpression';
        for (const openSource of spreadSources.size ? spreadSources : [source]) out.push({ openSource, iterated: true, directSpread });
      } else if (patternSlotHasDefault(entry.pattern, name)
        && !patternSlotValues(entry.pattern, source, name, { ...ctx, includeDefaults: false }).length) {
        out.push({ openSource: source });
      }
      // ... and the slots whose value is a receiver READ report themselves: that read is
      // synthesized over the receiver's span, so the slot is the only node naming the escape
      if (slots) for (const slot of patternReceiverSlotNodes(entry.pattern, source, name, ctx)) slots.add(slot);
    }
  }
  if (pairsSlotless) out.push(SLOTLESS_VALUE);
  return out;
}

// the containers a pattern pairs against in place of a source the pairer cannot index
// (`patternSlotValues`): each value a forwarding spelling may hand on (`readValues`) and, for an
// INVOCATION of a callee the escape census resolved, the one literal it yields - the reader descends
// both through the same call canon. a slot a parameter fills there holds the argument the filling
// call passes (`filled`: from the slot's node to the argument), never every caller's: a file destructuring
// N calls of one factory pairs N arguments, not N x N. any other value stands for itself, read slot
// by slot; null where the source is all there is
function pairedSources(aliases, source, seen, stop = null) {
  const callCallees = ALIAS_SCOPE_FACTS.get(aliases)?.callCallees;
  const sources = readValues(aliases, source, seen, Infinity, stop).map(value => {
    const invocation = invocationNode(value);
    const yielded = invocation && callCallees
      && resolvedCallYieldedContainer(invocation, call => callCallees.get(call), unwrapExpressionChain);
    if (!yielded) return { source: value, filled: null };
    const pairing = yielded.slots.length ? censusCallPairing(yielded.call) : null;
    if (!pairing || pairing.argsUnknown) return { source: yielded.literal, filled: null };
    const argumentsBySlot = new Map();
    for (const [, at, slot] of yielded.slots) {
      const argument = resolveCallArgument(pairing.args, at);
      if (argument) argumentsBySlot.set(slot, argument);
    }
    return { source: yielded.literal, filled: slot => argumentsBySlot.get(slot) };
  });
  return sources.length === 1 && sources[0].source === source ? null : sources;
}

// the value positions a SELECTING expression can hand a CONSTRUCTOR out through - the shared branch
// slots, minus the one arm that cannot carry one: `&&` hands its LEFT on only where that operand is
// FALSY, and a constructor reference never is. null where the node selects nothing
function selectingValueArms(node) {
  const slots = getFallbackBranchSlots(node);
  return slots ? (node.operator === '&&' ? ['right'] : slots).map(slot => node[slot]) : null;
}

// ... and what a value POSITION stands for once those hops are followed: an alias of an alias
// answers what the far end holds, and a name this file never bound - or one past the alias-chain
// ceiling (`withinAliasWalkBudget`) - stands for itself
function aliasedValues(aliases, node, seen, stop) {
  // the value canon answers NOTHING for a position the source left empty - an array hole
  const target = unwrapRuntimeExpr(node);
  if (target?.type !== 'Identifier' || stop?.(target)) return target ? [target] : [];
  return withinAliasWalkBudget(aliasedNameValues, { aliases, target, seen, stop }) ?? [target];
}

function aliasedNameValues({ aliases, target, seen, stop }) {
  const scopes = aliasReferenceScopes(aliases, target);
  const key = aliasBindingKey(aliases, target.name, scopes);
  if (seen.has(key)) return [target];
  seen.add(key);
  // The guard census also consumes this set by spelling; keep that observation beside identity.
  seen.add(target.name);
  const stored = storedValues(aliases, target.name, seen, null, scopes, stop);
  return stored.length ? stored.flatMap(value => aliasedValues(aliases, value, seen, stop)) : [target];
}

// ... and what a READER descending through a value position finds there: the alias graph's answer,
// with every spelling that hands another position's value on stepped through as the escape walk
// steps through it - the operands a spelling forwards (`forwardedValuePositions`) and a call that
// hands an argument straight back, which IS that argument (`peelPassthroughCalls`) - so a slot under
// a selection is read in each container the selection may yield. any other call stays itself: what
// it yields is its reader's to follow. walked off a stack in source order: a selection nests, and a
// value passes through such calls, as deeply as generated code chains them
function readValues(aliases, node, seen, maxSteps = Infinity, stop = null) {
  const passthrough = ALIAS_SCOPE_FACTS.get(aliases)?.passthrough;
  const initial = aliasedValues(aliases, node, seen, stop);
  if (!initial.length || initial.length === 1 && peelPassthroughCalls(initial[0], passthrough) === initial[0]
    && !forwardedValuePositions(initial[0])) return initial;
  const out = [];
  const work = initial.toReversed().map(value => ({ value }));
  while (work.length) {
    if (maxSteps-- === 0) return initial;
    const { position, value } = work.pop();
    if (position !== undefined) {
      for (const held of aliasedValues(aliases, position, seen, stop).toReversed()) work.push({ value: held });
      continue;
    }
    const argument = peelPassthroughCalls(value, passthrough);
    const next = stop?.(value) ? null : argument === value ? forwardedValuePositions(value) : [argument];
    if (next) for (const forwarded of next.toReversed()) work.push({ position: forwarded });
    else out.push(value);
  }
  return out;
}

// the operand positions a spelling hands its VALUE on from: each arm a selection may yield
// (`selectingValueArms`), a sequence's tail, an assignment's value - with the target a logical one
// may keep - and an awaited operand, what an await of a non-thenable hands on as `invocationNode`
// reads it. an `&&` (or `&&=`) hands its left on only where it is falsy, which is no slot at all: the
// value it stands for there is `SLOTLESS_VALUE`. null for any other node
function forwardedValuePositions(node) {
  switch (node?.type) {
    case 'ConditionalExpression': return selectingValueArms(node);
    case 'LogicalExpression': return node.operator === '&&' ? [SLOTLESS_VALUE, node.right] : selectingValueArms(node);
    case 'SequenceExpression': return [node.expressions.at(-1)];
    case 'AssignmentExpression': return node.operator === '||=' || node.operator === '??=' ? [node.left, node.right]
      : node.operator === '&&=' ? [SLOTLESS_VALUE, node.right] : [node.right];
    case 'AwaitExpression': return [node.argument];
  }
  return null;
}

// the value ONE key reads off a container this census can index - an object or array literal, or a
// class's own statics, the three shapes the container census itself indexes. a key this walk cannot
// fold, or a spread that may redefine the slot, hands back the container WHOLE (every leaf under it
// is reachable through that read, and this census owes the superset); a container that demonstrably
// holds no such slot hands back nothing. off anything ELSE the key reads a MEMBER, not a slot - the
// constructor it may sit on keeps its own entry, and the read resolves where it stands.
// Identity proofs request own data slots: an accessor's return does not establish storage.
function containerSlotValues(container, key, ownDataOnly = false, cache = null, readNode = null, aliases = null, privateKey = null) {
  // the container arrives off the alias graph, which carries whatever a slot held - a hole's
  // absent value included, and nothing is the answer for it
  if (!CENSUS_CONTAINER_TYPES.has(container?.type)) return [];
  if (key === null) return [container];
  if (container.type === 'ObjectExpression') {
    const match = objectLiteralSlotMember(container, key, ownDataOnly ? null : 'get', cache);
    if (match) return ownDataOnly && (match.kind === 'get' || match.kind === 'set') ? [] : memberSlotValues(match);
    // ... and a key it does not own may be INHERITED from the prototype a `__proto__:` member installs
    return container.properties.some(prop => prop.type === 'SpreadElement' || synthSlotName(prop) === null)
      || !ownDataOnly && objectLiteralPrototypeValue(container, true) ? [container] : [];
  }
  if (container.type === 'ArrayExpression') {
    const slot = arrayLiteralSlotValue(container, key);
    if (slot) return [slot];
    return container.elements.some(element => element?.type === 'SpreadElement') ? [container] : [];
  }
  // ... and a class's static, read like a literal's member: an accessor answers what it returns
  const censusKey = ALIAS_SCOPE_FACTS.get(aliases)?.censusKey;
  const ambiguousPrivate = privateKey === null && typeof key === 'string' && key.startsWith('#') && !isPrivateClassSlot(container, key);
  let candidates = null;
  const member = classStaticSlotMember(container, key, {
    readNode,
    keyOf: element => {
      const privateName = privateNameSpelling(element.key);
      if (privateKey === true && privateName === null || privateKey === false && privateName !== null) return undefined;
      const name = privateName
        ?? (element.computed && censusKey ? censusKey({ node: element.key }) : foldedPropertyKeyName(element));
      // Census paths name private slots with #. A public string with that spelling
      // is a distinct possible value, never proof that the private slot was served.
      if (ambiguousPrivate && name === key) {
        (candidates ??= []).push(...memberSlotValues(element));
        return undefined;
      }
      return name;
    },
    ignoreUnknown: true,
    unknown(element) {
      (candidates ??= []).push(...memberSlotValues(element));
    },
  });
  // An uncertain slot may expose any stored namespace. Keep the open alternative beside
  // those values so a single constructor candidate is never mistaken for a served read.
  // Unknown computed members expose candidates a pattern can guard; a static block cannot.
  if (ownDataOnly && (member === undefined || candidates)) return [];
  if (member === undefined) return [{ openSource: container }, ...containerSlotNodes(container)];
  if (candidates) return [{ openSource: container, guardedRead: true }, ...candidates, ...member ? memberSlotValues(member) : []];
  if (!member) return [];
  return ownDataOnly && (member.kind === 'get' || member.kind === 'set') ? [] : memberSlotValues(member);
}

// the value ONE member of such a container HOLDS. babel spells a method as the member node itself, a
// function node, where ESTree keeps that function under `value`: reading only `value` answered a HOLE
// for the babel spelling, and a chain landing on a hole reads as an escape. a member carrying no
// value at all (`static x;`) is the hole this really has
function memberSlotValues(member) {
  // Reading an accessor yields its return values, not the getter function itself.
  if (member.kind === 'get') return calleeReturnValues(member.value ?? member);
  if (member.kind === 'set') return [];
  if (FUNCTION_LIKE_NODE_TYPES.has(member.type)) return [member];
  return member.value ? [member.value] : [];
}

// EVERY value position one container holds, the key-blind twin of `containerSlotValues`: what a walk
// that names no key - a container handed out WHOLE - reaches through it. A class's members are all of
// them, not the statics the keyed read is limited to: whoever holds the constructor reads a static
// off it and an instance slot off anything it constructs, and this census owes the superset either way
function containerSlotNodes(container) {
  if (CLASS_NODE_TYPES.has(container?.type)) return (container.body?.body ?? []).flatMap(memberSlotValues);
  // a METHOD is a slot like any other, and babel spells it as its own node with the function ON the
  // property - reading `.value` alone dropped every method an object literal holds
  if (container?.type === 'ObjectExpression') {
    return container.properties.map(prop => prop.value ?? prop.argument
      ?? (FUNCTION_LIKE_NODE_TYPES.has(prop.type) ? prop : null)).filter(Boolean);
  }
  if (container?.type === 'ArrayExpression') return container.elements.filter(Boolean);
  return [];
}

// the values of a level a key can descend INTO - the census's own container shapes, and nothing else
function censusContainersOf(values) {
  return values.filter(value => CENSUS_CONTAINER_TYPES.has(value?.type));
}

// ... and the same filter over a ROOT expansion, held beside the expansion the name cache already
// keeps: a name read through N key paths filtered its whole expansion N times, and that filter WAS
// the scan - the levels below a root are narrow, so only this one is worth holding
function rootContainerValues(aliases, root, values, cache) {
  const entry = root?.type === 'Identifier'
    ? cache.get(aliasBindingKey(aliases, root.name, aliasReferenceScopes(aliases, root))) : null;
  if (!entry || entry.values !== values) return censusContainersOf(values);
  entry.containers ??= censusContainersOf(entry.values);
  return entry.containers;
}

// what the local CALLS of one chain level hand the rest of its path (`keys` from `index` on), each
// through its callee's actual returns: `{ values, followed, outside }` - the values read, the calls
// followed, and whether a read went outside the file. Receiver candidates take the slot a callee
// wrote into a returned container for what its literal spelled (`returnedWriteValue`); an escape
// answers through the complete graph, the literal and the write together.
function levelCallReads({ aliases, level, keys, index, state, written, receiverOnly }) {
  const facts = ALIAS_SCOPE_FACTS.get(aliases);
  let reads;
  // the rest of the path read off one value a call hands back, which reads outside where it does
  function readOn(value, rest) {
    const sub = chainSlotValues(aliases, value, state, written, rest, receiverOnly);
    reads.outside ||= sub.outside;
    return sub.values;
  }
  for (const value of facts?.callCallees ? level : []) {
    const call = unwrapRuntimeExpr(value);
    const callee = facts.callCallees.get(call);
    if (!callee || callee.async || callee.generator) continue;
    reads ??= { values: [], followed: new Set(), outside: false };
    const replacement = receiverOnly && facts.returnedWriteValue(value, keys[index]);
    if (replacement) {
      reads.followed.add(value);
      reads.values.push(...index + 1 === keys.length ? aliasedValues(aliases, replacement, new Set(), state.stop)
        : readOn(replacement, keys.slice(index + 1)));
      continue;
    }
    const active = state.returnCallees ??= new Set();
    if (active.has(callee) || active.size >= ALIAS_CHAIN_DEPTH) continue;
    active.add(callee);
    reads.followed.add(value);
    for (const returned of calleeReturnValues(callee)) {
      // a slot the callee fills from a parameter holds THIS call's argument, not every caller's
      const slot = callSlotArgument(call, callee, returned, keys.slice(index));
      const rest = slot && keys.slice(index + slot.consumed);
      if (slot) {
        reads.values.push(...rest.length ? readOn(slot.argument, rest) : aliasedValues(aliases, slot.argument, new Set(), state.stop));
        continue;
      }
      // ... and what the callee returns to EVERY call an escape hands on as ONE read of it, which
      // its walk expands once (`keyPathRead`): the values themselves would be pushed per call
      const shared = readOn(returned, keys.slice(index));
      if (receiverOnly) reads.values.push(...shared);
      else if (shared.length) reads.values.push(keyPathRead(returned, keys.slice(index)));
    }
    active.delete(callee);
  }
  return reads;
}

// the chains a member read stands for: its own, or - where its root is an alias of member paths alone
// (`aliasPathsOf`: `const v = box.inner; v.C`, `const { inner: v } = box`) - each such path with the read's keys,
// the slot the path's root files its writes under, which the read side folds into its walk the same way
function readChains(aliases, target) {
  const { root, keys } = memberChainKeys(target, memberReadKeyName);
  if (root?.type !== 'Identifier' || keys.includes(null)) return [target];
  const paths = bindingAliasPaths(aliases, root);
  return paths ? paths.map(path => keyPathRead(path.node, [...path.keys, ...keys])) : [target];
}
// ... asked once per binding, every read of it asking alike: one path per binding the path's root names and key
// path under it - a binding written through one path again and again (`({ self: w } = globalThis)`) stands for it once
const ALIAS_PATHS = new WeakMap();
function bindingAliasPaths(aliases, root) {
  const scopes = aliasReferenceScopes(aliases, root);
  const key = aliasBindingKey(aliases, root.name, scopes);
  let byBinding = ALIAS_PATHS.get(aliases);
  if (!byBinding) ALIAS_PATHS.set(aliases, byBinding = new Map());
  if (!byBinding.has(key)) {
    const paths = aliasPathsOf(aliases, root.name, scopes);
    const distinct = new Map();
    if (paths) for (const path of paths) {
      const spelled = `${ aliasBindingKey(aliases, path.root, aliasReferenceScopes(aliases, path.node)) }\0${ JSON.stringify(path.keys) }`;
      if (!distinct.has(spelled)) distinct.set(spelled, path);
    }
    byBinding.set(key, paths && distinct.values().toArray());
  }
  return byBinding.get(key);
}
// ... the member paths a name stands for as an alias of them (`aliasTargetsOf`): every value of it a member path,
// an arm of one or a pattern's source down the key path to it, through plain aliases - or null where a value of
// it is anything else, or a key on the way is unknown
function aliasPathsOf(aliases, name, scopes, seen = new Set()) {
  if (seen.has(name)) return null;
  seen.add(name);
  const paths = [];
  for (const { value, paired } of aliasEntriesInScope(aliases, name, scopes)) {
    const held = value?.type ? unwrapRuntimeExpr(installedWriteValue(value)) : null;
    let inner = null;
    if (paired) inner = null;
    else if (held?.type === 'Identifier') inner = aliasPathsOf(aliases, held.name, aliasReferenceScopes(aliases, held), seen);
    else if (held) inner = aliasTargetsOf(held);
    else if (value?.pattern) {
      inner = (patternRootKeyPathsFor(value.pattern, name, null) ?? [[null]]).flatMap(keys => aliasTargetsOf(value.source, keys));
    }
    if (!inner?.every(path => path?.keys.length && !path.keys.includes(null))) return null;
    paths.push(...inner);
  }
  return paths.length ? paths : null;
}
// ... and whether a write may replace a slot such a chain lands on, as the read side asks the mutation census's
// record (`containerSlotRecordWritten`): by the declaration the chain's root binds, through its plain aliases
// (`canonicalSlotPaths`) - a write through a wrapper slot holding the container (`{ inner: M }`) re-homed onto it
// there. without the read side's proofs: what may be written is not served
function recordedSlotWrite(programNode, aliases, chain) {
  const { root, keys } = memberSlotPath(chain);
  if (!keys) return false;
  const records = CONTAINER_SLOT_RECORDS.get(programNode)?.();
  if (!records) return false;
  const { writtenContainerSlots: slots, containers, containerSlotIndex: index, qualify, plainAliases, slotPathMemo } = records;
  const scopes = aliasReferenceScopes(aliases, root);
  const declared = scopes ? [qualify(root.name, scopes)].filter(Boolean) : index.byName.get(root.name) ?? [];
  return declared.some(declaredKey => canonicalSlotPaths(plainAliases, declaredKey, keys, slotPathMemo)
    .some(([container, path]) => !path || containerSlotRecordWritten(
      { slots, unrootedKeys: index.unrootedKeys },
      [container],
      path,
      typeof path[0] === 'string' && path[0].startsWith('#') ? {
        wildcard(key, prefix) {
          const literals = containers.get(container)?.literals;
          return prefix === key && literals?.length && literals.every(({ literal }) => isPrivateClassSlot(literal, path[0]));
        },
        write() { return false; },
      } : null,
    )));
}
// ... and whether a name stands for one some write reassigns (`guarded`) through plain aliases alone - itself, or a
// name its every value spells (`const held = X`): what the identity guard of that name's writes names
function standsForGuardedName(aliases, guardedKeys, node, seen = new Set()) {
  const scopes = aliasReferenceScopes(aliases, node);
  if (!scopes) return false;
  const key = aliasBindingKey(aliases, node.name, scopes);
  if (seen.has(key)) return false;
  seen.add(key);
  if (guardedKeys.has(key)) return true;
  const entries = aliasEntriesInScope(aliases, node.name, scopes);
  const names = entries.map(({ value }) => unwrapRuntimeExpr(value)).filter(value => value?.type === 'Identifier');
  return names.length > 0 && names.length === entries.length
    && names.some(value => standsForGuardedName(aliases, guardedKeys, value, seen));
}

// the READ of a key path off a value, synthesized as a pattern's receiver slot is (`receiverSlotRead`):
// a walk that follows member chains resolves it through the chain memo, once however often it meets it
function keyPathRead(value, keys) {
  return keys.reduce((object, key) => receiverSlotRead(object, key), value);
}

// the most containers the receiver index files one write under. laying each write out into every container its
// binding may hold costs a binding reassigned to k literals and written through k times k^2 entries, so a write
// landing on more is filed once under `ANY_CENSUS_CONTAINER`, which a read of that slot of any container
// finds: the index over-records what a slot may hold, never cuts it
const MAX_LAID_OUT_CONTAINERS = 64;
const ANY_CENSUS_CONTAINER = Object.freeze({ type: 'AnyCensusContainer' });

// the values a member chain READS, through the same hops the resolvers walk to name the very same
// slot: the chain's root resolves to the containers its name holds, each key descends one level, and
// a level holding a local call descends what its callee returns (`levelCallReads`). `reached` is
// every name the descent read a value through; `outside` marks a hop that may read off a value the file does
// not hold, and `absent` a container of the file holding no slot under a key the chain reads
function chainSlotValues(aliases, node, state, written, selectedKeys = null, receiverOnly = false) {
  let depth = 0;
  let privateSlots = null;
  const { root, keys } = memberChainKeys(node, hop => {
    const key = memberReadKeyName(hop);
    // Only source keys distinguish #x from ["#x"]. A synthetic Identifier named #x
    // is an untyped census path and keeps the conservative answer for both slots.
    if (typeof key === 'string' && key.startsWith('#') && (hop.computed || privateNameSpelling(hop.property) !== null)) {
      (privateSlots ??= new Map()).set(depth, !hop.computed);
    }
    depth++;
    return key;
  });
  if (selectedKeys) keys.push(...selectedKeys);
  if (!keys.length) return NO_CHAIN_SLOT;
  // the slot a read NAMES: the root plus the key path. A synthesized member borrows its receiver's
  // span, so its own node is never a stable name for it - this pair is. an IDENTIFIER root is named
  // by its binding, not its position: two reads of one binding are one question, while namesakes
  // in separate functions must keep separate answers. The leading NUL keeps a binding key out
  // of the positions' number space. A generated root without a span keeps its identity plus
  // the key path: a synthesized member is fresh on every visit, but its root is not. Static
  // initialization is positional: reads before and after a block's write cannot share an answer.
  const scopes = root?.type === 'Identifier' ? aliasReferenceScopes(aliases, root) : null;
  const binding = root?.type === 'Identifier' ? aliasBindingKey(aliases, root.name, scopes) : null;
  const rootKey = binding === null ? nodePositionKey(root) : `\0${ binding }`;
  let slotMemo = state.slots;
  if (rootKey === null) {
    if (!slotMemo.has(root)) slotMemo.set(root, new Map());
    slotMemo = slotMemo.get(root);
  }
  // Most scopes cannot observe a class midway through static initialization.
  const staticInitializers = ALIAS_SCOPE_FACTS.get(aliases)?.staticInitializers;
  const position = staticInitializers?.size && scopes ? scopes.reduce((outer, scope) => {
    const values = staticInitializers.get(scope);
    const initializer = values && values[childSpanOwnerIndex(values, node)];
    if (!initializer) return outer;
    let region = `${ outer }:${ initializer.start }:`;
    if (initializer.type === 'StaticBlock') {
      const writes = state.staticWrites ??= new WeakMap();
      for (const key of keys) region += writesKeyBefore(initializer, key, node, writes) ? '1' : '0';
    }
    return region;
  }, '') : '';
  const memoPath = JSON.stringify(keys) + (privateSlots ? JSON.stringify([...privateSlots]) : '');
  const sharedKey = rootKey === null ? memoPath : rootKey + memoPath;
  const slotKey = position ? sharedKey + position : sharedKey;
  const shared = slotMemo.get(sharedKey);
  const memo = position && !shared?.positionIndependent ? slotMemo.get(slotKey) : shared;
  if (memo) return memo;
  const seen = new Set();
  // Publish before following local returns: recursive calls can revisit the same selection.
  const answer = {
    expanded: false,
    outside: false,
    absent: false,
    values: [],
    reached: seen,
    depth: keys.length,
    positionIndependent: !!position,
  };
  slotMemo.set(slotKey, answer);
  let level = chainRootValues(aliases, root, seen, state.roots, state.stop);
  // landing nowhere means two different things, and only one of them is an escape. A container of this
  // file that has no such slot was read for a hole or a key past the end, and hands nothing out; a
  // value this census cannot index (`globalThis`, the result of a call no arm follows) is read OUTSIDE
  // the file, which is the escape - at ANY hop and beside whatever else the hop holds, so a selection
  // of the realm and a container still reads the realm. a hop left with nothing to read from counts
  // as outside. `aliasedValues` answers a bare name with the name itself, so neither the root nor the
  // fact of a descent tells the two apart
  let outside = false;
  // ... and a container of this file the read finds no such slot in, which hands nothing out but names no
  // value either: where another hop lands on one, the read holds that or `undefined`
  let absent = false;
  // the path a write would have been recorded under, followed key by key beside the descent - a
  // name this walk cannot spell, or a key it cannot fold, names no slot for a write to land in
  // ... filed by BINDING in the receiver index, by every name of the binding's alias class in the
  // name index (`aliasWriteNames`)
  const owners = binding === null ? [] : (receiverOnly ? [binding] : aliasWriteNames(written, binding, root.name))
    .filter(owner => written?.has(owner) || PATH_EDGES.get(written)?.has(owner));
  const path = owners.length ? [] : null;
  const returnedValues = [];
  for (const [index, key] of keys.entries()) {
    // All paths through one binding share the container list for that root.
    const containers = index === 0 ? rootContainerValues(aliases, root, level, state.roots) : censusContainersOf(level);
    const calls = levelCallReads({ aliases, level, keys, index, state, written, receiverOnly });
    if (calls) returnedValues.push(...calls.values);
    // ONE pass over the level answers both questions the key asks of it - which values it can
    // descend INTO, and whether one is read outside the file. asked separately, a wide root
    // expansion was walked twice per key, and a level is mostly values no key descends
    outside ||= calls?.outside || !level.length || containers.length !== level.length && level.some(value => !calls?.followed.has(value)
      && !value.opaqueSource && !value.openSource && !CENSUS_CONTAINER_TYPES.has(value.type) && !PRIMITIVE_LITERAL_TYPES.has(value.type));
    // ... and a key read off a value with no slot (`isSlotlessValue`) reads none: where it does not throw it
    // yields a value of the same kind, which the level below holds beside the slots its containers fill
    const slotless = level.some(isSlotlessValue) ? [SLOTLESS_VALUE] : [];
    if (answer.positionIndependent && containers.some(value => CLASS_NODE_TYPES.has(value.type))) answer.positionIndependent = false;
    const slots = containers.map(value => containerSlotValues(
      value,
      key,
      false,
      null,
      node,
      aliases,
      privateSlots?.get(depth - index - 1) ?? null,
    ));
    absent ||= key !== null && slots.some(held => !held.length);
    const filed = containers.flatMap((value, at) => [
      ...slots[at],
      ...receiverOnly ? writtenSlotValues(written, value, JSON.stringify([key])) : [],
      ...receiverOnly ? writtenSlotValues(written, value, '["*"]') : [],
    ]);
    // ... and a write filed for every container lands in this level's too, read once for all of them - in a
    // file whose index filed one so (`MAX_LAID_OUT_CONTAINERS`)
    if (receiverOnly && containers.length && written?.has(ANY_CENSUS_CONTAINER)) {
      filed.push(
        ...writtenSlotValues(written, ANY_CENSUS_CONTAINER, JSON.stringify([key])),
        ...writtenSlotValues(written, ANY_CENSUS_CONTAINER, '["*"]'),
      );
    }
    level = [
      // An unknown slot of a selected constructor is an open read of its own.
      // Passing that property out does not pass its receiver's namespace out.
      ...level.filter(value => value.opaqueSource || value.openSource)
        .map(value => value.iterated && !value.projected ? { ...value, projected: true } : value),
      ...slotless,
      ...filed.flatMap(slot => readValues(aliases, slot, seen, Infinity, state.stop)),
    ];
    if (path !== null && key !== null) {
      path.push(key);
      // the slot's own written values: what the LITERAL spelled is not all a read of it lands on
      const pathKey = JSON.stringify(path);
      level = [...level, ...owners.flatMap(owner => [
        ...readWrittenValues(aliases, writtenSlotValues(written, owner, pathKey), seen, state),
        ...receiverOnly ? readWrittenValues(aliases, writtenSlotValues(written, owner, '["*"]'), seen, state) : [],
      ])];
    }
  }
  // Reads within a static block depend on their position only when they descend into a class.
  if (answer.positionIndependent) slotMemo.set(sharedKey, answer);
  return Object.assign(answer, { outside, absent, values: [...level, ...returnedValues] });
}

// Candidate-only counterpart of the returned-slot transfer. The scoped census resolves the
// installed value where it was written; callers keep the original call and its receiver.
// Null means no replacement proof, while an empty set excludes the dead initial constructor.
function returnedContainerWriteCandidates(programNode, call, keys) {
  if (!keys.length) return null;
  const aliases = CTOR_ALIAS_INITS.get(programNode);
  const facts = ALIAS_SCOPE_FACTS.get(aliases);
  const value = facts?.returnedWriteValue(call, keys[0]);
  if (!value) return null;
  const state = { names: new Set(), roots: new Map(), slots: new Map() };
  const values = keys.length === 1 ? [value]
    : chainSlotValues(aliases, value, state, facts.receiverWrites, keys.slice(1), true).values;
  const names = new Set();
  for (const selected of values) stampEscapesFrom(programNode, selected, {
    names,
    state,
    containers: new Set(),
    receiverOnly: true,
    strictMembers: true,
  });
  return names;
}

// the values a reader takes off a list of written values (`readValues`), once per walk: a landing ending in the
// wildcard hands every read below its prefix the same list (`landingValues`). the names the first reader
// passed through join each later one's, as those of a cached root do (`chainRootValues`)
function readWrittenValues(aliases, list, seen, state) {
  if (!list.length) return list;
  const cache = state.writtenReads ??= new WeakMap();
  let read = cache.get(list);
  if (!read) {
    const passed = new Set();
    cache.set(list, read = { passed, values: list.flatMap(value => readValues(aliases, value, passed, Infinity, state.stop)) });
  }
  for (const each of read.passed) seen.add(each);
  return read.values;
}

// Follow the same value positions as chainRootValues, but leave each name
// for the binding cache instead of expanding it again at every use.
function chainRootArms(aliases, node) {
  return readValues(aliases, node, new Set(), Infinity, value => value.type === 'Identifier');
}

// Many short aliases can share a binding with many writes. Cache each binding's
// answer to the question: a flag, two namespaces or the built-in mutator pairs.
// A cycle shares its answer only once complete. A query beneath a member cycle
// cut keeps its answers local to that query.
function queryRootValues(aliases, node, roots, field, read) {
  // The null key records an unresolved possible write. A proof for ordinary
  // reads must never infer a realm from an exhausted budget.
  const possible = field && field !== 'realmProxy';
  const cache = field ? roots : new Map();
  // A cut must not hide a shorter path to the same binding. Reuse partial
  // answers only within this query at the same depth, even on a branching chain.
  let truncated = false;
  let partial;
  const active = new Map();
  const pending = [];
  function visit(value, result) {
    if (value.type !== 'Identifier' || !aliases?.has(value.name)) {
      read(value, result);
      return Infinity;
    }
    const scopes = aliasReferenceScopes(aliases, value);
    const entries = aliasEntriesInScope(aliases, value.name, scopes);
    if (!entries.length) {
      read(value, result);
      return Infinity;
    }
    // These maps otherwise use string binding keys. The entry list identifies
    // this binding in this pass without sharing results across census phases.
    let answers = cache.get(entries);
    if (!answers) cache.set(entries, answers = {});
    if (active.has(entries)) return active.get(entries);
    const previous = answers[field] ?? partial?.[pending.length]?.get(entries);
    if (previous) {
      for (const [key, item] of previous) result.set(key, item);
      return Infinity;
    }
    const start = pending.length;
    active.set(entries, start);
    pending.push(entries);
    const found = new Map();
    const seen = new Set([aliasBindingKey(aliases, value.name, scopes), value.name]);
    // A pattern can select a different slot at each read of a shared source.
    // Once that source exceeds the write ceiling, its slot may be a writer or its target.
    const pattern = possible && entries.some(entry => entry.value.pattern);
    const pastCeiling = pattern ? source => source?.type === 'Identifier'
      && writesPastCeiling(aliasEntriesInScope(aliases, source.name, aliasReferenceScopes(aliases, source))) : null;
    const values = storedValues(aliases, value.name, seen, null, scopes, pastCeiling);
    if (!values.length) read(value, found);
    let first = start;
    for (const source of values) {
      if (pastCeiling?.(runtimeChainRoot(source.openSource ?? source))) {
        found.set(null, null);
        continue;
      }
      // Only follow aliases for a direct store. Unwrapping an await or a choice
      // would make an indirect write look like a write to the original binding.
      for (const arm of field === 'directStore' ? [source] : chainRootArms(aliases, source)) {
        const reached = withinAliasWalkBudget(() => visit(arm, found));
        if (reached === null) {
          truncated = true;
          if (possible) found.set(null, null);
          else read(arm, found);
        } else if (reached < first) first = reached;
      }
    }
    // Each pending binding has contributed to its parent. Only the earliest
    // binding in a cycle can publish the complete union for the whole group.
    if (first === start) {
      while (pending.length > start) {
        const key = pending.pop();
        active.delete(key);
        if (truncated) ((partial ??= [])[pending.length] ??= new Map()).set(key, found);
        else cache.get(key)[field] = found;
      }
    }
    for (const [key, item] of found) result.set(key, item);
    return first;
  }
  const result = new Map();
  for (const arm of chainRootArms(aliases, node)) visit(arm, result);
  return result;
}

// the root of a chain resolves per BINDING, not per slot: a minified bundle reads one container through
// thousands of slots, and re-deriving the root for each turned a 350ms census into minutes. A name
// that stands for itself is not cached - that answer is the absence of one
function chainRootValues(aliases, root, seen, cache, stop = null) {
  const name = root?.type === 'Identifier' ? root.name : null;
  if (name === null) return readValues(aliases, root, seen, Infinity, stop);
  const key = aliasBindingKey(aliases, name, aliasReferenceScopes(aliases, root));
  const cached = cache.get(key);
  if (cached) {
    for (const visited of cached.seen) seen.add(visited);
    return cached.values;
  }
  const values = readValues(aliases, root, seen, Infinity, stop);
  if (values.length !== 1 || values[0] !== root) cache.set(key, { seen: new Set(seen), values });
  return values;
}

// the identifier a JSX tag NAME is rooted in: `<Map />` names it directly, while `<Map.Provider />`
// reads props off the root, so only that root is a runtime reference to a binding
function jsxTagNameRoot(name) {
  let cur = name;
  while (cur?.type === 'JSXMemberExpression') cur = cur.object;
  return cur?.type === 'JSXIdentifier' ? cur : null;
}

// is this slot value held by a member NO holder of the class can read? a private name is spellable
// only inside the class body, so it leaves with nothing when the class itself is handed out.
// A census key string proves this only without a public or unknown key of the same spelling.
function isPrivateClassSlot(container, slot, privateKey = false) {
  if (!CLASS_NODE_TYPES.has(container?.type)) return false;
  return typeof slot === 'string' && slot.startsWith('#') && (container.body?.body ?? [])
    .some(member => member.static && privateNameSpelling(member.key) === slot)
    && (privateKey || (container.body?.body ?? []).every(member => !member.static || privateNameSpelling(member.key) !== null
      || (foldedPropertyKeyName(member) ?? slot) !== slot));
}

// the return STATEMENTS a block body spells, memoized per BODY node: the escape walk and the
// value census both ask it of the same helpers, and `collectOwnReturns` walks the whole body
const CALLEE_RETURN_STATEMENTS = new WeakMap();
function calleeReturnStatements(callee) {
  const body = callee?.body;
  if (!body || body.type !== 'BlockStatement') return [];
  let returns = CALLEE_RETURN_STATEMENTS.get(body);
  if (!returns) CALLEE_RETURN_STATEMENTS.set(body, returns = collectOwnReturns(body));
  return returns;
}

// the ARGUMENT a call passes for the first slot `keys` reach in a literal its callee returns, where the
// callee fills that slot from a parameter (`calleeYieldedContainer`), with how many keys the slot
// consumed: `{ argument, consumed }`, or null where the keys meet no such slot or the call spells no
// argument for it (a missing one, one behind an opaque spread). the container is the callee's own
// fact, asked once per callee NODE however many calls reach it
const CALLEE_YIELDED_CONTAINERS = new WeakMap();
function callSlotArgument(call, callee, returned, keys) {
  let yielded = CALLEE_YIELDED_CONTAINERS.get(callee);
  if (yielded === undefined) {
    CALLEE_YIELDED_CONTAINERS.set(callee, yielded = calleeYieldedContainer(callee, { unwrap: unwrapExpressionChain }) ?? null);
  }
  if (!yielded || yielded.literal !== unwrapExpressionChain(returned)) return null;
  const hit = yielded.slots.find(([keyPath]) => keyPath.length <= keys.length
    && keyPath.every((key, at) => String(key) === String(keys[at])));
  const pairing = hit && censusCallPairing(call);
  const argument = pairing && !pairing.argsUnknown ? resolveCallArgument(pairing.args, hit[1]) : null;
  return argument ? { argument, consumed: hit[0].length } : null;
}

// what a call hands its caller: the expression an arrow yields, or every return the body spells.
// memoized per callee NODE: the answer is a property of the function, and a walk that reaches the
// same helper twice would otherwise re-walk its whole body for the same list
const CALLEE_RETURN_VALUES = new WeakMap();
function calleeReturnValues(callee) {
  const memo = CALLEE_RETURN_VALUES.get(callee);
  if (memo) return memo;
  const values = callee.body && callee.body.type !== 'BlockStatement' ? [callee.body]
    : calleeReturnStatements(callee).map(ret => ret.argument).filter(Boolean);
  CALLEE_RETURN_VALUES.set(callee, values);
  return values;
}

// does a value the callee returns read one of its parameters, or the arguments object? a parameter
// list this canon cannot name - a slot writing THROUGH a member - reads as one that is read
function returnsReadParameters(callee, referencesArguments) {
  if (referencesArguments) return true;
  const names = collectParamBindingNames(callee.params ?? []);
  return names === null || calleeReturnValues(callee).some(value => [...names].some(name => identifierReferencedInSubtree(value, name)));
}

// the callee arm of the escape walk: a call this census indexed STANDS for what its callee hands
// back, and one callee is reached from many calls - expanding it ONCE per walk is what keeps the
// step ceiling a backstop instead of a running time. the callee is a source node, so identity folds
// it; the synthesized members the walk feeds itself never arrive here. ... except where the callee
// returns a container it fills from CONFINED parameters: the call hands out THIS call's arguments in
// those slots, once per call, and the container's other values once per callee - never the
// parameters themselves, whose stored values are every caller's arguments
function pushCalleeReturns(work, expanded, stands, sideChannel = null, call = null) {
  sideChannel?.callees?.add(stands);
  // Async and generator calls wrap their return values; neither directly yields a namespace.
  if (sideChannel?.receiverOnly && (stands.async || stands.generator)) return;
  // a static receiver query follows no container field, the arguments in those slots included
  const slotted = call && !sideChannel?.receiverOnly && confinedSlotArguments(call, stands);
  if (slotted) {
    work.push(...slotted.args);
    if (expanded.has(stands) || expanded.has(slotted.literal)) return;
    expanded.add(slotted.literal);
    work.push(...slotted.others);
    return;
  }
  if (expanded.has(stands)) return;
  expanded.add(stands);
  work.push(...calleeReturnValues(stands));
}

// the container proofs one census result asks of its callees (`confinedSlotArguments`), kept while it runs: a
// callee is reached from many calls, and a render may rewrite its body before a later ask
let containerProofs = null;
function withContainerProofs(result) {
  return () => {
    const outer = containerProofs;
    containerProofs ??= new Map();
    try {
      return result();
    } finally {
      containerProofs = outer;
    }
  };
}

// the arguments a call passes into the slots its callee's returned container fills from CONFINED
// parameters (`calleeYieldedContainer`), with every other slot the container - and a container
// nested in it - hands out, or null where the proof does not hold for every slot parameter of this
// call (an unconfined one, an argument the pairing cannot place)
function confinedSlotArguments(call, callee) {
  let yielded = containerProofs?.get(callee);
  if (yielded === undefined) {
    yielded = calleeYieldedContainer(callee, { unwrap: unwrapRuntimeExpr });
    containerProofs?.set(callee, yielded);
  }
  const pairing = yielded?.slots.every(([, at]) => yielded.confined.has(at)) && censusCallPairing(call);
  if (!pairing || pairing.argsUnknown) return null;
  const args = yielded.slots.map(([, at]) => resolveCallArgument(pairing.args, at));
  if (args.some(argument => !argument)) return null;
  const params = new Set(yielded.slots.map(([, at]) => dropLeadingThisParam(callee.params)[at].name));
  const others = [];
  const containers = [yielded.literal];
  while (containers.length) {
    for (const slot of containerSlotNodes(containers.pop())) {
      const value = unwrapRuntimeExpr(slot);
      if (value?.type === 'ObjectExpression' || value?.type === 'ArrayExpression') containers.push(value);
      else if (!(value?.type === 'Identifier' && params.has(value.name))) others.push(slot);
    }
  }
  return { args, others, literal: yielded.literal };
}

// Return one identifier or member leaf, or enqueue the values a carrier forwards. Identifiers are
// returned here; members need the caller's slot resolution.
// Every child re-enters the same call/alias dispatch, including calls nested in returned containers
// or class heritage. A step yields at most one leaf, so no per-step collections are needed.
function stampEscapingLeaves(node, work, receiverOnly = false, ownStatics = false, handedClasses = null) {
  // a zero-arg IIFE hands out its RETURN value, and the same peel every value canon takes on the
  // way into a container / global resolution puts the escape on the reference the source forwards
  const target = peelIifeReturnTarget(unwrapRuntimeExpr(node));
  if (!target || typeof target !== 'object') return;
  // a CONTAINER forwards every slot it holds, and WHICH shapes are containers is this census's own
  // answer everywhere else: a hand-listed literal pair here left a class - a container to the keyed
  // read, to the write census and to the container index alike - handing out nothing at all
  if (CENSUS_CONTAINER_TYPES.has(target.type)) {
    // A subclass exposes its base statics too. Queue the base first so the stack still visits
    // member values in source order before heritage.
    // An own-slot query stops at the class: neither its writes nor its own value are the base.
    if (CLASS_NODE_TYPES.has(target.type) && !ownStatics) {
      handedClasses?.add(target);
      work.push(target.superClass);
    }
    // A static receiver query observes the value and its base, not namespaces stored in fields.
    if (receiverOnly) return;
    let privateSlots;
    const members = target.body?.body;
    if (members) for (const member of members) {
      if (!member.type?.startsWith('ClassPrivate') && privateNameSpelling(member.key) === null) continue;
      privateSlots ??= new Set();
      privateSlots.add(member);
      privateSlots.add(member.value);
      privateSlots.add(member.body);
    }
    for (const slot of containerSlotNodes(target).toReversed()) {
      if (!privateSlots?.has(slot)) work.push(slot);
    }
    return;
  }
  // a FUNCTION handed out hands its RETURNS on with it: whoever holds it calls it and reads what
  // comes back. reached here rather than assumed at the definition, so a function that leaves
  // nowhere owes nothing. Multiple return paths do not make the definition an escape: a call
  // consumed locally still keeps its returned namespace local.
  if (FUNCTION_LIKE_NODE_TYPES.has(target.type)) {
    if (!receiverOnly) work.push(...calleeReturnValues(target).toReversed());
    return;
  }
  switch (target.type) {
    // a JSX tag name is an identifier in every way this walk cares about - it
    // names a binding; only the node type differs between the two spellings of the same reference
    case 'JSXIdentifier':
    case 'Identifier':
      // the escaping value may be an ALIAS of the constructor rather than the reference itself
      // (`const B = Map; class C extends B`), and the reference sits in the alias's own init -
      // reported as the leaf NODE here and followed by its name once the whole file has been
      // walked. the node, not the name alone: whether it reaches the realm is a question about the
      // scope this one was spelled in, and two leaves of one name may answer it differently
      return target;
    // a value spelled as a container READ hands out whatever the slot holds, and the reference
    // sits wherever the container was written - recorded as a CHAIN here and followed once the
    // whole file has been walked, exactly like a bare alias name
    case 'MemberExpression':
    case 'OptionalMemberExpression': return target;
    case 'SpreadElement': work.push(target.argument); return;
  }
  const positions = forwardedValuePositions(target);
  if (positions) work.push(...positions.toReversed());
}

// the escape half's ANSWER, for the plugin slot that outlives the walk: built OUT here so what it
// closes over is the name sets and nothing else. taken from inside the walk it would capture
// that scope's context - the escape list, the deferred writes, the alias graph, all of them holding
// the file's own nodes - and a plugin instance keeping the answer would keep the tree with it
function escapedNameAnswer({ names, conditionalNames, heldInSlot, globalOnly, unnamedReadNames, ownEscapes, handedClasses }) {
  const answer = {
    // `own` separates an escape of the constructor itself from one through a subclass.
    has: (name, held = false, own = false) => own ? ownEscapes.has(name)
      : names.has(name) || (held ? heldInSlot.has(name) : globalOnly.has(name)),
    hold: name => heldInSlot.add(name),
    handsOut: (name, cls) => names.has(name) && (!cls || handedClasses?.has(cls) === true),
    readsUnnamedStatic: name => unnamedReadNames.has(name),
  };
  return conditionalNames?.size ? {
    ...answer,
    withoutSelectionReads: () => escapedNameAnswer({
      names,
      heldInSlot: new Set(heldInSlot),
      globalOnly,
      unnamedReadNames,
      ownEscapes,
      handedClasses,
    }),
    has: (name, held, own) => answer.has(name, held, own) || !!held && !own && conditionalNames.has(name),
  } : answer;
}

// A scoped class read can discharge a subclass handout (a captured builtin call),
// but not a separate handout of its base. Reuse the escape walk's own-slot policy:
// the latter reaches the constructor itself without following class heritage.
function ownEscapedCtorNames(programNode, escaped) {
  const names = new Set();
  // Value resolution is shared; the own/inherited distinction belongs to visitation only.
  const channel = {
    names,
    containers: new Set(),
    ownStatics: true,
    state: escapeWalkStateFor(ESCAPE_CENSUS.get(programNode)),
    visit: { names: new Set(), expanded: new WeakSet() },
  };
  for (const node of escaped) stampEscapesFrom(programNode, node, channel);
  return names;
}

// the known return hint of calling a global's member chain: a static method's, or the global's own
// call, which is no construction (`String(x)` is a string); a deeper chain has none
function knownGlobalCallReturn(name, keys) {
  const { constructors, globalMethods, staticMethods } = knownBuiltInReturnTypes;
  if (keys.length > 1) return undefined;
  if (keys.length) return Object.hasOwn(staticMethods[name] ?? {}, keys[0]) ? staticMethods[name][keys[0]] : undefined;
  if (Object.hasOwn(globalMethods, name)) return globalMethods[name];
  const signature = Object.hasOwn(constructors, name) ? constructors[name] : undefined;
  return typeof signature === 'string' ? signature : signature?.call;
}

// the type whose instance methods a known return hint names, a primitive through its wrapper; a
// directive, a union or a type the instance table lists nothing for names none
function returnHintOwner(hint) {
  const type = typeof hint === 'string' ? hint : hint?.type;
  const owner = PRIMITIVE_WRAPPERS[type] ?? type;
  return typeof owner === 'string' && Object.hasOwn(knownBuiltInReturnTypes.instanceMethods, owner) ? owner : null;
}

// how many values one computed key may fold to before the census stops listing them (`censusKeyNames`),
// and the name a well-known symbol key stands for there: a slot no static is spelled as
const COLLECTION_FAMILIES = new Set(['Map', 'Set', 'WeakMap', 'WeakSet']);
const MAX_KEY_VALUES = 16;
const WELL_KNOWN_SYMBOL_KEY = '@@symbol';

function constructorArm(node) {
  const value = unwrapRuntimeExpr(node);
  return value?.type === 'Identifier' && isKnownGlobalName(value.name) ? value : null;
}

function constructorSelection(init) {
  return init?.type === 'ConditionalExpression' && (constructorArm(init.consequent) || constructorArm(init.alternate));
}

function presenceCtorSelection(value) {
  const init = unwrapRuntimeExpr(value);
  if (!constructorSelection(init)) return false;
  const test = unwrapRuntimeExpr(init.test);
  return EQUALITY_OPERATORS.has(test.operator)
    && (unwrapRuntimeExpr(test.left)?.operator === 'typeof' || unwrapRuntimeExpr(test.right)?.operator === 'typeof');
}

// Only a branch the scoped usage pass will substitute can discard an alternative in the escape census.
function recordSelectedCtor(at, adapter, selected) {
  const { node, scope } = at;
  const decision = adapter.decidedSelection(node, { scope, path: at, adapter });
  const value = decision?.substituted && constructorArm(node[decision.fold]);
  if (value) selected.set(node, value);
}

export function selectedCtorInitializers(roots, adapter) {
  const selected = new WeakMap();
  for (const root of roots) root.traverse({
    VariableDeclarator(path) {
      const { id, init } = path.node;
      if (id.type === 'Identifier' && constructorSelection(unwrapRuntimeExpr(init))) {
        recordSelectedCtor(peelTransparentWrapperPath(path.get('init')), adapter, selected);
      }
    },
  });
  return selected;
}

const originalRealmCaptures = new WeakMap();

// Record a local receiver's source before either emitter lowers its initializer or class heritage.
// Expose the initial realm arm before classifying a member or destructure through it.
export function prepareRepeatedRealmReads(program, mutated, adapter, escaped, injector, replace, visitMember) {
  if (!mutated?.size || !program) return;
  const names = mutatedGlobalSlotNames(mutated);
  const realms = names.filter(name => POSSIBLE_GLOBAL_OBJECTS.has(name));
  if (!realms.length && names.every(name => !isKnownStaticGlobal(name))) return;
  const captures = new WeakMap();
  originalRealmCaptures.set(mutated, captures);
  const roots = [];
  const nested = [];
  function remember(path, source, key) {
    const value = unwrapRuntimeExpr(source);
    if (!value || adapter.isOptedOut?.(path.node)) return;
    const captured = capturedRealmConstructor(value, { path, scope: path.scope, adapter }, path.node !== source);
    if (!captured) return;
    captures.set(path.node, captured);
    if (captured.realm && key && hasNarrowEntry(captured.name) && hasOwnStaticDefinition(captured.name, key)) escaped?.hold(captured.name);
    return captured;
  }
  function rememberClass(path) {
    remember(path, path.node.superClass);
  }
  const staticReads = new Set();
  function rememberStaticRead(receiver, keys, path) {
    if (!receiver || keys.every(key => key !== null && !hasNarrowEntryStaticKey(key))) return;
    // A bare builtin's static has its own entry. Only values reached through a realm can widen its held constructor.
    if (receiver.type === 'Identifier') {
      const source = followConstIdentifierInit({ node: receiver, ctx: { scope: path.scope, path, adapter } }, { definite: true });
      if (source.node.type === 'Identifier' && isKnownStaticGlobal(source.node.name)
        && !adapter.hasBinding({ ...source.ctx, name: source.node.name, read: source.node })) return;
    }
    const candidates = new Set();
    const visit = { names: new Set(), expanded: new WeakSet() };
    stampEscapesFrom(program.node, receiver, { names: candidates, containers: new Set(), receiverOnly: true, strictMembers: true, visit });
    for (const name of candidates) if (keys.some(key => key === null || hasOwnStaticDefinition(name, key))) staticReads.add(name);
  }
  function rememberStaticMember(path) {
    const { node } = path;
    const receiver = unwrapRuntimeExpr(node.object);
    const key = staticMemberKeyName(node);
    if (key && hasStaticDefinitionKey(key) && isMemberAccessNode(receiver)
      && (realms.length || isMutatedStaticPair('globalThis', staticMemberKeyName(receiver), mutated))) {
      const capture = remember(peelTransparentWrapperPath(path.get('object')), receiver, key);
      const parent = climbTransparentWrapperPath(path).parentPath?.node;
      if (capture && hasOwnStaticDefinition(capture.name, key)
        && (isMemberAccessNode(parent) || isCallShape(parent) && parent.callee === path.node
          || parent?.id?.type === 'ObjectPattern' || parent?.left?.type === 'ObjectPattern')) nested.push(path);
    }
    if (realms.length && (isMemberAccessNode(receiver) || isCallShape(receiver) || receiver.type === 'Identifier' && key !== null)) {
      rememberStaticRead(receiver, [key], path);
    }
  }
  program.traverse({
    MemberExpression: rememberStaticMember,
    OptionalMemberExpression: rememberStaticMember,
    ...realms.length ? {
      ObjectPattern(path) {
        const host = path.parentPath.node;
        const receiver = host.id === path.node ? host.init : host.left === path.node && host.right;
        if (receiver) {
          const keys = path.node.properties.filter(prop => !isRestProperty(prop)).map(foldedPropertyKeyName);
          rememberStaticRead(unwrapRuntimeExpr(receiver), keys, path);
        }
      },
    } : {},
    ClassDeclaration: rememberClass,
    ClassExpression: rememberClass,
    Identifier(path) {
      const { name } = path.node;
      const read = climbTransparentWrapperPath(path);
      const parent = read.parentPath?.node;
      const member = isMemberAccessNode(parent) && parent.object === read.node && parent;
      const owner = member && staticMemberKeyName(member);
      if (member && (member.computed || hasStaticDefinitionKey(owner)) && !isTSTypeOnlyIdentifierPath(path)) {
        remember(path, path.node, owner);
      }
      if (!realms.includes(name) || adapter.isOptedOut?.(path.node) || isTSTypeOnlyIdentifierPath(path)) return;
      const enclosing = parent?.type === 'LogicalExpression' && (parent.operator !== '&&' || parent.right === read.node)
        && climbTransparentWrapperPath(read.parentPath).parentPath?.node;
      const selectionPattern = enclosing?.id ?? enclosing?.left;
      if (!(member || selectionPattern?.type === 'ObjectPattern'
        || parent?.type === 'VariableDeclarator' && parent.init === read.node
        || parent?.type === 'ArrayExpression' && climbTransparentWrapperPath(read.parentPath).parentPath?.node.type === 'ForOfStatement'
        || (parent?.type === 'AssignmentExpression' || parent?.type === 'AssignmentPattern') && parent.right === read.node)) return;
      if (adapter.hasBinding({ name, scope: path.scope, path })) return;
      if (parent.type === 'AssignmentExpression'
        && ownRepeatedGlobalRead({ kind: 'global', name }, path, ownOutputTests(injector))) return;
      const consumer = owner && climbTransparentWrapperPath(read.parentPath).parentPath?.node;
      const key = isMemberAccessNode(consumer) && staticMemberKeyName(consumer);
      if (key && hasOwnStaticDefinition(owner, key) && !adapter.served?.({ kind: 'global', name: owner }, path)?.substituted) {
        remember(read.parentPath, parent, key);
      }
      const pattern = parent?.id ?? parent?.left;
      const loop = parent.type === 'ArrayExpression' && climbTransparentWrapperPath(read.parentPath).parentPath?.node;
      const binding = loop?.type === 'ForOfStatement' && loop.left.declarations?.[0]
        || (parent.type === 'VariableDeclarator' || parent.type === 'AssignmentPattern') && pattern?.type === 'Identifier' && parent;
      roots.push({ path, name, owner, consumer, pattern, binding });
    },
  });
  // Every binding and class above was classified against the original program.
  for (const { path, name, owner, consumer, pattern, binding } of roots) {
    if (!replace(path, name)) continue;
    if (!owner) {
      if (binding) {
        const origin = { realmBinding: name };
        captures.set(binding, origin);
        captures.set(binding.id ?? binding.left, origin);
      }
      if (pattern?.type === 'ObjectPattern' && pattern.properties.some(isRestProperty)) captures.set(pattern, { realm: name });
      for (const ctor of staticReads) escaped?.hold(ctor);
      continue;
    }
    if (!hasNarrowEntry(owner)) continue;
    function needsIndex(key) { return key === null || hasOwnStaticDefinition(owner, key); }
    const slotPattern = consumer?.id ?? consumer?.left;
    // A static read through a returned or stored constructor still needs its index.
    const direct = isMemberAccessNode(consumer) ? needsIndex(staticMemberKeyName(consumer))
      : slotPattern?.type === 'ObjectPattern' && slotPattern.properties.some(prop => needsIndex(foldedPropertyKeyName(prop)));
    if (direct || staticReads.has(owner)) escaped?.hold(owner);
  }
  for (const read of nested) visitMember(read);
}

// Mutation and scope facts are ready when the emitter knows which alternatives it will keep.
// A shallow Program leaves the original tree's flow tables in place.
export function selectedCtorEscapes(path, adapter, census, options) {
  if (!census.heldCtorSelections?.size) return census.escapedCtorNames;
  const selectedInits = new Map();
  let directReadsOnly = !!census.escapedCtorNames.withoutSelectionReads;
  for (const decl of census.heldCtorSelections) {
    // Parsed inputs have spans. A caller-supplied Babel AST may only have node identity.
    const at = pathOfNode(path, decl) ?? ownerWritePathIndex(path).get(decl);
    if (!at) {
      directReadsOnly = false;
      continue;
    }
    const init = peelTransparentWrapperPath(at.get('init'));
    recordSelectedCtor(init, adapter, selectedInits);
    if (directReadsOnly) {
      const { receivers, references } = census.selectionReads;
      const refs = references.get(decl.id.name);
      const arm = selectedInits.get(init.node);
      const other = arm === init.node.consequent ? init.node.alternate : init.node.consequent;
      // Object and Reflect calls can describe writes elsewhere in the file.
      directReadsOnly = arm && realmGlobalName(path.node, arm) === arm.name && arm.name !== 'Reflect' && arm.name !== 'Object'
        && other.type === 'Identifier' && !isKnownGlobalName(other.name) && !at.scope.getBinding(other.name)
        && at.parentPath.node.kind === 'const' && !programExposesDeclaration(path.node, at)
        && at.parentPath.parentPath?.node.type !== 'ExportNamedDeclaration'
        && refs?.length > 0 && refs.every(node => {
        if (!receivers.has(node)) return false;
        const ref = pathOfNode(path, node) ?? ownerWritePathIndex(path).get(node);
        const member = ref?.parentPath;
        const call = member?.parentPath;
        if (!isMemberAccessNode(member?.node) || member.node.object !== node || member.node.computed
            || !isCallShape(call?.node) || call.node.callee !== member.node) return false;
        // Recognizing the callee changes the treatment of arguments and the return value.
        // Only literals and external names have no local constructor to hand out here.
        const use = call.parentPath.node;
        return (use.type === 'ExpressionStatement'
            || use.type === 'VariableDeclarator' && use.id.type === 'Identifier' && !references.has(use.id.name))
            && call.node.arguments.every(arg => PRIMITIVE_LITERAL_TYPES.has(arg.type)
              || arg.type === 'Identifier' && arg.name !== 'arguments' && !isKnownGlobalName(arg.name) && !call.scope.getBinding(arg.name)
              && !census.selectionReads.written.has(arg.name));
      });
    }
  }
  if (directReadsOnly) return census.escapedCtorNames.withoutSelectionReads();
  if (!selectedInits.size) return census.escapedCtorNames;
  return collectFileCensus(path.node, [
    mutationShapesReducer(options.packages, true),
    escapedCtorReferencesReducer({ ...options, selectedInits, preserveRealmReads: true }),
  ], { isolated: true }).escapedCtorNames;
}

// Per-file constructor escapes, resolved after every declaration and alias source is recorded.
// eslint-disable-next-line max-statements -- the escape census factory: one closure per fact table it publishes
export function escapedCtorReferencesReducer({
  isOptedOut = null,
  selectedInits = null,
  packages = null,
  preserveRealmReads = false,
} = {}) {
  let presenceSelections;
  const optedOutNodes = isOptedOut ? new WeakSet() : null;
  let census = null;
  let programNode = null;
  const memberCallees = new Map();
  const parameterSources = new Map();
  // the NAMES half of the census, handed to the file census so the entry decision reads it without
  // holding the program: this set outlives the walk, the AST must not
  const ctorNames = new Set();
  const globalOnly = new Set();
  const heldInSlot = new Set();
  const retainedPatterns = [];
  // ... and the constructors a static read the claim side does not name may land on, apart from those
  // handed out: where the build defines no module for one, only such a read owes its statics. the values
  // read so: a receiver read by a key no canon names, and a value a function of this file takes, whose
  // reads of it the claims do not attribute
  const unnamedReadNames = new Set();
  const unnamedReadSources = [];
  // the value POSITIONS that hand a reference out, collected during the walk and stamped from
  // `result` - only there is the alias graph complete
  const escaped = new Set();
  const jsxEscaped = [];
  // the NAMES an assignment writes, and those of them no declaration reaches: the realm's slot of the name
  const nameWriteTargets = [];
  // Numeric updates consume the claim budget without adding constructor or key values.
  const updateTargets = [];
  const wrappedWriteNames = new Set();
  const realmSlotTargets = new WeakSet();
  // ... and the names an export specifier hands out, which only the finished declarations tell from a type
  const exportedSpecifierLocals = [];
  const exportedDeclBindings = [];
  // ... and the names the program's own top level binds, which another script reads by name where the program runs
  // as its top level: a `var` or function is the realm's slot, a `let` / `const` / `class` its shared lexical scope
  const topLevelNames = [];
  function noteTopLevelNames(node, frame) {
    if (node.type === 'ClassExpression') return;
    // a `var` past every lexical frame binds at the file root and a `let` / `const` / `class` in the Program itself,
    // while a function in a top-level block hoists to the file root as well
    const { enclosing } = declarationScopesOf(node, frame);
    if (node.type === 'FunctionDeclaration' ? frame?.atTopLevel : enclosing === null || enclosing === programNode) {
      walkPatternIdentifiers(node.id, id => topLevelNames.push({ id, scopes: frame.scopes }));
    }
  }
  const aliasInit = new Map();
  const written = new Map();
  const unrootedKeys = new Set();
  // A bare read or named export makes writes to the name observable. Only actual references
  // contribute scopes to member-callee resolution; an export alone leaves its bucket empty.
  const bareReadRefs = new Map();
  const receiverBorrows = new WeakMap();
  function bareRefsForName(name) {
    let refs = bareReadRefs.get(name);
    if (!refs) bareReadRefs.set(name, refs = []);
    return refs;
  }
  // Computed reads often belong to receivers never queried as method owners. Keep the
  // walk linear and only group these references if a queried name actually occurs.
  const unreadableOwnerNames = new Set();
  const unreadableOwnerRefs = [];
  let unreadableByName;
  function unreadableRefsForName(name) {
    if (!unreadableOwnerNames.has(name)) return null;
    unreadableByName ??= Map.groupBy(unreadableOwnerRefs, node => node.name);
    return unreadableByName.get(name);
  }
  // ... save a read binding another name to it (`const A = K`): the alias binding, by name and owner. a class
  // owner reads two more apart: a construction's callee and a subclass's heritage (`classStaticsHandedOut`)
  const ownerAliasReads = new Map();
  const chainedLiteralTargets = new WeakMap();
  const chainedAssignValues = new WeakMap();
  const constructedRefs = new Map();
  const exposedThis = new WeakSet();
  const exposingInstanceMembers = new WeakMap();
  const heritageRefs = new Map();
  // ... and the names read THROUGH a key, which is what makes a written slot observable at all: the
  // receiver a write replaces is no read of one, so a container written and never looked at again
  // hands its value to nobody, on either flavor
  const readsThrough = new Set();
  const readsThroughRefs = [];
  const memberObjects = new WeakSet();
  // A conditional or replaced alias can yield a constructor through an identity guard. The
  // outer member then reads the yielded value directly, so that constructor carries its family.
  // Record the source receivers before either binding rewrites them; the existing escape walk
  // below supplies the per-name obligation together with the other retained container values.
  const guardedAliases = new Set();
  const guardedAliasTargets = [];
  let resolvedGuardedKeys;
  function guardedKeySet() {
    if (!resolvedGuardedKeys) {
      resolvedGuardedKeys = new Set();
      const { scopeIds } = ALIAS_SCOPE_FACTS.get(aliasInit);
      for (const entry of guardedAliasTargets) {
        const owner = entry.scopes ? declarations.resolve(entry.name, entry.scopes) : entry.owner;
        resolvedGuardedKeys.add(`${ entry.name }\0${ scopeId(scopeIds, owner) }`);
      }
    }
    return resolvedGuardedKeys;
  }
  function isGuardedBinding(name, scopes, owner = undefined) {
    if (!guardedAliases.has(name)) return false;
    const keys = guardedKeySet();
    if (owner !== undefined) return keys.has(`${ name }\0${ scopeId(ALIAS_SCOPE_FACTS.get(aliasInit).scopeIds, owner) }`);
    return scopes ? keys.has(aliasBindingKey(aliasInit, name, scopes)) : true;
  }
  const memberReceivers = [];
  // the call each member read is the callee of, wrappers stepped over: whether the identity guard renders
  // over the read turns on it (`bareReceiverGuardRenders`). the walk is top-down - a call is filed before
  // the member it invokes
  const invokingCalls = new WeakMap();
  const restSources = [];
  const restValues = [];
  let hasOpaqueIteration = false;
  const writeTargetRefs = new WeakSet();
  const localCallables = new Map();
  const exportedCallableNames = new Set();
  // Count declarations by name AND owner: a namesake in another scope cannot open this caller set.
  const bindingCounts = new Map();
  const nonCalleeNameUses = new Set();
  // the function-likes whose parameters wait for the whole-walk verdict below
  const parameterHosts = new Map();
  const parameterNames = new WeakMap();
  function namesOfParameters(host) {
    if (!parameterNames.has(host)) parameterNames.set(host, collectParamBindingNames(host.params));
    return parameterNames.get(host);
  }
  const closedParameterHosts = new WeakSet();
  // the functions that bind a `this` some expression reads: a receiver an invoker hands one of them
  // reaches whatever it does with that `this`
  const thisReaders = new WeakMap();
  // the STATIC members of each class with a heritage, by member: a static context reads `super.X` off
  // that heritage, and `this.X` too where the class defines no own static X (`heritageStaticReceiver`)
  const heritageStaticMembers = new WeakMap();
  const passthrough = new Map();
  const callCallees = new WeakMap();
  const callNodes = [];
  let hasBind = false;
  let applyForwarders;
  let invokerMutationCache;
  let hasPureImports = null;
  let hasRequireName = false;
  const unreadCallResults = new WeakSet();
  const installedTargetRefs = new Set();
  // every call of the file as the invocation canon reads it, minted once the walk is over: the
  // pairing asks the census's own binding facts, and those are whole only then
  const pairings = new WeakMap();
  const returnedWriteSummaries = new WeakMap();
  const returnedWriteValues = new WeakMap();
  const literalSlotMembers = new WeakMap();
  const setterStoreHosts = new Set();
  const ignoredWriteValues = new WeakSet();
  // the identifier references whose callee-or-not verdict waits for those pairings
  const nameUses = [];
  let referencesByName;
  let referencesByBinding;
  let reassignedCallableWrites;
  let reassignedCallableOwners;
  let hasWithStatement = false;
  function bindingReferences(name, owner) {
    referencesByBinding ??= new Map();
    let byOwner = referencesByBinding.get(name);
    if (!byOwner) {
      referencesByName ??= Map.groupBy(nameUses, ref => ref.name);
      byOwner = new Map();
      const references = referencesByName.get(name);
      if (references) for (const ref of references) {
        const refOwner = declarations.resolve(name, referenceScopes.get(ref) ?? []);
        let list = byOwner.get(refOwner);
        if (!list) byOwner.set(refOwner, list = []);
        list.push(ref);
      }
      referencesByBinding.set(name, byOwner);
    }
    return byOwner.get(owner) ?? [];
  }
  let paramNamesCache;
  let resolvedOutsideCache;
  let closedTargetCache;
  function resolveBindingOutsideBody(name, node, fallbackScopes) {
    const owners = node && outerEvaluatedOwners.get(node);
    const scopes = (node && referenceScopes.get(node)) ?? fallbackScopes;
    if (!scopes) return undefined;
    const defOwners = owners && definitionTimeOwners.get(node);
    const top = scopes.at(-1);
    let tag = 0;
    if (owners) {
      if (defOwners?.has(top)) tag = 3;
      else if (owners.has(top)) tag = 2;
      else tag = 1;
    }
    const cacheKey = `${ name }\0${ tag }`;
    let byName = resolvedOutsideCache?.get(scopes);
    if (byName?.has(cacheKey)) return byName.get(cacheKey);
    let resolved;
    if (!owners) {
      resolved = declarations.resolve(name, scopes);
    } else {
      const inner = declarations.resolve(name, scopes);
      if (inner !== undefined && !owners.has(inner)) {
        resolved = inner;
      } else {
        const cache = paramNamesCache ??= new WeakMap();
        const filtered = [];
        for (const scope of scopes) {
          if (owners.has(scope)) {
            // Definition-time slots (computed method keys, decorators, extends) cannot see parameters either.
            if (!defOwners?.has(scope) && (ownerParamNames(scope, cache)?.has(name)
              || scope.type === 'FunctionExpression' && scope.id?.name === name)) {
              filtered.push(scope);
            }
            continue;
          }
          filtered.push(scope);
        }
        resolved = declarations.resolve(name, filtered);
      }
    }
    if (!byName) (resolvedOutsideCache ??= new WeakMap()).set(scopes, byName = new Map());
    byName.set(cacheKey, resolved);
    return resolved;
  }
  function isReassignedCallable(name, owner, allowedTarget = null) {
    const writes = reassignedCallableWrites?.get(name);
    if (!writes) return !!allowedTarget;
    reassignedCallableOwners ??= new Map();
    let owners = reassignedCallableOwners.get(name);
    if (!owners) {
      owners = new Map();
      for (const { id, scopes } of writes) {
        const targetOwner = resolveBindingOutsideBody(name, id, scopes);
        owners.set(targetOwner, owners.has(targetOwner) ? null : id);
      }
      reassignedCallableOwners.set(name, owners);
    }
    return allowedTarget ? owners.get(owner) !== allowedTarget : owners.has(owner);
  }
  const memberUses = [];
  const callablePropertyWrites = new Map();
  let hasPrototypeSetter = false;
  let prototypeAssignments;
  let writtenMutatorSlots;
  const callablePropertyScopes = new WeakMap();
  let assignedMemberReads;
  let programStatements;
  // the container reads through a key this census cannot fold, decided against the finished alias graph
  const opaqueReads = new Map();
  // the `in` tests by a key the walk cannot fold, each as the member read of that key
  const presenceTests = [];
  const propertyProbes = [];
  const memberReaders = new WeakMap();
  let effectfulRealmReaders;
  let hasDisabledConstructor = false;
  let borrowedCalls;
  let borrowedCallers;
  let symbolWriteTargets;
  const argumentsHosts = new WeakSet();
  const argumentsReferenceCache = new WeakMap();
  const knownCtorCandidateCache = new WeakMap();
  const builtinCallees = new WeakMap();
  const boundCalls = new WeakMap();
  const invokedReceivers = new WeakSet();
  const builtinAliases = new Map();
  let censusPaths;
  // A pattern reads its container once. A superseded initializer cannot supply its
  // callee, even if that initializer had a different constructor in the same slot.
  function capturedBuiltin(root, keys, depth) {
    if (written.size) return null;
    const entries = aliasEntriesInScope(aliasInit, root.name, aliasReferenceScopes(aliasInit, root));
    const pattern = entries.length === 1 && entries[0].value;
    const source = pattern?.source;
    if (source?.type !== 'Identifier' || !(aliasInit.get(source.name)?.length > 1)
      || callablePropertyWrites.has(source.name)) return null;
    const reaching = receiverEntries(source, aliasReferenceScopes(aliasInit, source), censusPaths ??= new Map());
    if (reaching.length !== 1 || !reaching[0].target) return null;
    // A call between the write and capture can mutate the container without a local store.
    const capture = syntheticNodeAncestry(programNode, source, censusPaths)?.parentPath;
    const decl = capture?.parentPath;
    const body = statementListOf(decl?.parentPath?.node);
    const prevIndex = body ? childSpanOwnerIndex(body, decl.node) - 1 : -1;
    const previous = prevIndex >= 0 ? body[prevIndex]?.expression : null;
    if (capture?.node.init !== source || decl?.node.declarations?.[0] !== capture.node
      || previous?.type !== 'AssignmentExpression' || previous.left !== reaching[0].target) return null;
    const sourceScopes = aliasReferenceScopes(aliasInit, source) ?? referenceScopes.get(source) ?? [];
    const sourceBinding = declarations.resolve(source.name, sourceScopes);
    if (chainedLiteralOpened(reaching[0].value, 'setter', [[source.name, sourceBinding]])) return null;
    const values = patternSlotValues(pattern.pattern, reaching[0].value, root.name, { preservesBody: true, readsThrough: true });
    return values.length === 1 ? builtinCallee(values[0], keys, depth + 1) : null;
  }
  function resolveChainedTargetBinding(entry) {
    const { node, assignment, owner } = entry;
    if (node.type !== 'Identifier') return undefined;
    for (let current = syntheticNodeAncestry(programNode, node, censusPaths ??= new Map()); current; current = current.parentPath) {
      if (current.node.type === 'WithStatement') return undefined;
    }
    const scopes = referenceScopes.get(node);
    const binding = assignment ? (scopes ? declarations.resolve(node.name, scopes) : undefined) : owner;
    if (binding === undefined || programTopLevelIsRealm(programNode) && (!binding || binding === programNode)) return undefined;
    return binding;
  }
  function isPlainAssignTarget(ref) {
    const parent = peelTransparentExprAncestorPath(syntheticNodeAncestry(programNode, ref, censusPaths ??= new Map()))?.parentPath?.node;
    return parent?.type === 'AssignmentExpression' && parent.operator === '=' && unwrapRuntimeExpr(parent.left) === ref;
  }
  function chainedLiteralOpened(literal, kind, skip = []) {
    const targets = literal && chainedLiteralTargets.get(literal);
    if (!targets) return false;
    for (const entry of targets.values()) {
      const binding = resolveChainedTargetBinding(entry);
      if (binding === undefined) return true;
      if (kind === 'setter' || skip.some(([name, link]) => name === entry.node.name && link === binding)) continue;
      const { name } = entry.node;
      if ((!binding || binding === programNode) && exportedCallableNames.has(name)) return true;
      if (openedBy('write', name, binding)) return true;
      if (kind === 'write') continue;
      if (unreadableRefsForName(name)?.some(ref => {
        const owner = declarations.resolve(name, referenceScopes.get(ref) ?? []);
        return owner === binding || owner === undefined;
      })) return true;
      if (readsThrough.has(name)) {
        referencesByName ??= Map.groupBy(nameUses, ref => ref.name);
        if (referencesByName.get(name)?.some(ref => {
          if (!memberObjects.has(ref)) return false;
          const owner = declarations.resolve(name, referenceScopes.get(ref) ?? []);
          return owner === binding || owner === undefined;
        })) return true;
      }
      const reads = bareReadRefs.get(name);
      if (reads) for (const ref of reads) {
        const owner = declarations.resolve(name, referenceScopes.get(ref) ?? []);
        if (owner !== binding && owner !== undefined || isPlainAssignTarget(ref)) continue;
        const alias = ownerAliasReads.get(ref);
        if (!alias || openedBinding(alias.name, alias.owner)) return true;
      }
    }
    return false;
  }
  const builtinArguments = new Set();
  // Name a builtin through the census's scoped aliases. Explicit property stores need its
  // namespace and method; other builtin arguments still create no family obligation.
  // A local namesake or an unknown receiver is no proof. `returns` is the known return hint
  // of invoking it, which types a call the next member reads off.
  function builtinCallee(raw, trailing = [], depth = 0) {
    if (depth > ALIAS_CHAIN_DEPTH) return false;
    // a pure import is the builtin its entry names, as the scoped stage reads it: a prior pass mints
    // `_Reflect$set` where the source spelled `Reflect.set`
    const minted = !trailing.length && mutatorPairFromEntry(pureEntryOf(peelCalleeValue(raw)));
    if (minted) return { ...minted, returns: knownGlobalCallReturn(minted.namespace, [minted.method]) };
    const { root, keys } = memberChainKeys(peelCalleeValue(raw), member => member.computed
      ? computedKeyStaticName(member.property) : memberKeyName(member));
    keys.push(...trailing);
    if (!root || keys.includes(null)) return false;
    if (root.type === 'Identifier') {
      if (callablePropertyWrites.has(root.name) && (keys.length !== 1 || !isBuiltinMutator({ namespace: root.name, method: keys[0] })
        || classifyRealmReference(root) !== 'proven' || writtenMutatorSlots.has(mutatedStaticKey(root.name, keys[0]))
        || writtenMutatorSlots.has(mutatedStaticKey(root.name, MUTATED_MEMBERS_UNKNOWN)))) return false;
      if (aliasInit.has(root.name)) {
        const scopes = aliasReferenceScopes(aliasInit, root);
        const binding = aliasBindingKey(aliasInit, root.name, scopes);
        const cacheKey = `${ binding }${ JSON.stringify(keys) }`;
        if (builtinAliases.has(cacheKey)) return builtinAliases.get(cacheKey);
        const values = storedValues(aliasInit, root.name, new Set([binding, root.name]), null, scopes);
        if (values.length) {
          builtinAliases.set(cacheKey, false);
          let known = null;
          // Stop at the first unknown alternative; later cyclic aliases need no expansion.
          const allKnown = classifyRealmReference(root) !== 'maybe' && values.every(value => {
            const candidate = builtinCallee(value, keys, depth + 1);
            if (!candidate) return false;
            known = !known || known.namespace === candidate.namespace && known.method === candidate.method
              && known.returns === candidate.returns ? candidate : { namespace: null, method: null };
            return true;
          });
          if (!allKnown) known = capturedBuiltin(root, keys, depth);
          builtinAliases.set(cacheKey, known);
          return known;
        }
      }
      if (classifyRealmReference(root) !== 'proven' || !isKnownGlobalName(root.name)) return false;
      // A proxy's first non-proxy key must name a builtin, not an arbitrary user global.
      let { name } = root;
      while (POSSIBLE_GLOBAL_OBJECTS.has(name) && keys.length) name = keys.shift();
      if (!isKnownGlobalName(name)) return null;
      const returns = knownGlobalCallReturn(name, keys);
      if (keys.length && returns === undefined && !(keys.length === 1 && hasOwnStaticDefinition(name, keys[0]))) return null;
      return { namespace: name, method: keys.length === 1 ? keys[0] : null, returns };
    }
    if (!keys.length) return false;
    if (keys.length !== 1) return false;
    // ... and a member of a FUNCTION is a builtin only where `Function.prototype` carries it: any other key
    // is the user's own member (`Object.assign(fn, { make })`), whose body the census cannot read here
    const owner = builtinValueOwner(root, depth);
    const methods = owner === null ? null : knownBuiltInReturnTypes.instanceMethods[owner];
    return methods && Object.hasOwn(methods, keys[0]) ? { namespace: null, method: null, returns: methods[keys[0]] } : null;
  }
  // the type whose instance methods a builtin callee's receiver reads: a literal's or a function's own,
  // or what a builtin call returns (`Array.from(x).map`, `s.split(',').map`)
  function builtinValueOwner(node, depth) {
    if (node.type === 'NewExpression') {
      const ctor = builtinCallee(node.callee, [], depth + 1);
      return ctor && ctor.method === null ? ctor.namespace : null;
    }
    if (FUNCTION_LIKE_NODE_TYPES.has(node.type)) return 'Function';
    if (node.type === 'ArrayExpression') return 'Array';
    if (node.type === 'StringLiteral' || node.type === 'TemplateLiteral'
      || node.type === 'Literal' && typeof node.value === 'string') return 'String';
    return node.type === 'CallExpression' || node.type === 'OptionalCallExpression'
      ? returnHintOwner(builtinCallee(node.callee, [], depth + 1)?.returns) : null;
  }
  function referencesArguments(callee) {
    if (!argumentsReferenceCache.has(callee)) {
      argumentsReferenceCache.set(callee, argumentsHosts.has(callee) && referencesArgumentsObject(callee));
    }
    return argumentsReferenceCache.get(callee);
  }
  // Parameter accountability only changes constructor-family coverage when the value can reach a
  // known global spelling. Large modules contain many ordinary calls; proving their arguments inert
  // here avoids walking every callee body while keeping the uncertain cases on the conservative path.
  function carriesKnownCtor(raw, activeNames = new Set()) {
    const node = unwrapRuntimeExpr(raw);
    if (!isASTNode(node)) return false;
    if (knownCtorCandidateCache.has(node)) return knownCtorCandidateCache.get(node);
    knownCtorCandidateCache.set(node, false);
    let carries = node.type === 'Identifier' && isKnownGlobalName(node.name);
    if (!carries && hasPureImports && node.type === 'Identifier') {
      const owner = entryToGlobalHint(pureImportEntryOfProgram(programNode, node.name, packages));
      carries = POSSIBLE_GLOBAL_OBJECTS.has(owner) || owner === 'Reflect' || hasConstructorEntry(owner);
    }
    if (!carries && isMemberAccessNode(node)) carries = isKnownGlobalName(escapeStampedName(node));
    if (!carries && node.type === 'Identifier' && !activeNames.has(node.name)) {
      activeNames.add(node.name);
      const initializers = aliasInit.get(node.name);
      if (initializers) for (const { value } of initializers) {
        if (carriesKnownCtor(value?.type ? value : value?.opaqueSource ?? value?.source, activeNames)) {
          carries = true;
          break;
        }
      }
      activeNames.delete(node.name);
    }
    if (!carries) walkAstChildren(node, child => {
      carries ||= carriesKnownCtor(child, activeNames);
    });
    knownCtorCandidateCache.set(node, carries);
    return carries;
  }
  // the member-slot writes this file spells, recorded as the walk sees them and published under the
  // program straight away: both reducers stamp from a finished walk, and only a record that is
  // already whole answers the same to whichever of them runs first
  const slotWrites = [];
  let arrayIteratorMayBeWritten;
  let iterationWrites;
  let iteratorStores;
  let nestedPatternSources;
  // The declarations and reference scopes distinguish the realm's value from a local binding.
  // Alias and callee resolution also read these scopes, so ordinary local names must be recorded.
  const declarations = createDeclaredNameIndex();
  // An empty ordinary declaration holds undefined only while no other declaration or write
  // supplies a value. Reuse the scope lattice; catch/parameter/iteration bindings stay opaque.
  const uninitializedDeclarations = new Map();
  // ... and the half of them whose VALUES this census cannot enumerate. a parameter holds whatever
  // the CALLER passed, a catch parameter whatever was thrown, an import local whatever the other
  // module exports, a for-x head binding whatever the iteration yielded: the alias graph cannot
  // enumerate their exact values, so a leaf spelling one is no proof the realm's constructor stayed home -
  // `function f({ Map } = globalThis) { return Map }` hands the realm's value straight out through
  // a parameter. every OTHER binding is accountable, and accountable without a second walk: the
  // graph either holds the values it took - and the escape walk reaches whatever they name on its
  // own, stamping it where it stands - or the binding is a declaration whose value is the function
  // or class itself, which no realm constructor can be
  const unaccountableDeclarations = createDeclaredNameIndex();
  // ... and the enum blocks among the declarations, by name, each with the scope its name binds in: a
  // member read off one is a key its literal initializer spells (`censusKeyValues`)
  const enumBlocks = new Map();
  let invokedEnums;
  const referenceScopes = new WeakMap();
  const staticInitializers = new Map();
  // ... and, for a reference standing in one, the node whose scope it is spelled INSIDE but
  // evaluated OUTSIDE. two such slots: a parameter list, its own lexical region, where a default and
  // a parameter decorator alike run before the body exists; and the definition-time slots, which run
  // where the class is defined. `function f(x = hand(Map)) { var Map = 1 }` and `class B {
  // [hand(Map)]() { var Map = 1 } }` both hand the realm's constructor out, and a census frame reads
  // neither: a body `var` lands on the FUNCTION node, which stands in the chain of these slots
  // exactly as it does in the body's. so the owner is recorded as its slots are visited and dropped
  // from the chain the lookup walks - an outer scope still shadows, and a closure written inside the
  // slot keeps every binding of its own. the region frames of a use (`useRegionFrames`) are the path-side
  // home of the first half, unreachable from a census that holds no paths; the second asks the canon
  // predicate directly
  const outerEvaluatedOwners = new WeakMap();
  const definitionTimeOwners = new WeakMap();
  function markOuterOwnerSubtree(roots, owner, defTime) {
    while (roots.length) {
      const current = roots.pop();
      if (typeof current?.type !== 'string') continue;
      // every owner, not the outermost alone: a computed key written inside a parameter default
      // stands outside two scopes at once, and trimming one of them leaves the other shadowing
      if (current.type === 'Identifier') {
        let owners = outerEvaluatedOwners.get(current);
        if (!owners) outerEvaluatedOwners.set(current, owners = new Set());
        owners.add(owner);
        if (defTime) {
          let def = definitionTimeOwners.get(current);
          if (!def) definitionTimeOwners.set(current, def = new Set());
          def.add(owner);
        }
      }
      walkAstChildren(current, child => roots.push(child));
    }
  }
  function recordOuterEvaluatedRegion(node) {
    const hasParams = FUNCTION_LIKE_NODE_TYPES.has(node.type);
    const hasDefinitionSlots = node.decorators?.length || node.superClass || node.computed === true && node.key;
    if (!hasParams && !hasDefinitionSlots) return;
    const paramRoots = [];
    const defRoots = [];
    if (hasParams) {
      const { params } = node;
      if (params) for (const param of params) {
        paramRoots.push(param);
        // Babel TS stores legacy decorators of typed defaulted params on `AssignmentPattern.left`.
        for (let current = param; current;) {
          if (current.decorators?.length) defRoots.push(...current.decorators);
          current = current.type === 'TSParameterProperty' ? current.parameter
            : current.type === 'AssignmentPattern' ? current.left
            : current.type === 'RestElement' ? current.argument
            : null;
        }
      }
    }
    // the property gate the path-side climb uses: only a node HOLDING one of those slots can answer
    // the canon predicate, and the read is what keeps the walk off it on every other node
    if (hasDefinitionSlots) {
      walkAstChildren(node, child => {
        if (definitionTimeSlotOf(node, child)) defRoots.push(child);
      });
    }
    if (paramRoots.length) markOuterOwnerSubtree(paramRoots, node, false);
    if (defRoots.length) markOuterOwnerSubtree(defRoots, node, true);
  }
  // the pure ENTRY a callee - or any value position - is bound to, through the alias hops this census
  // recorded: a program-root default import or require of a pure entry, in its own scope chain so a local
  // namesake answers nothing, and the interop wrapper's default slot module lowering leaves
  // (`invoke.default` over `_interopRequireDefault(require(...))`). the alias walk answers a bare
  // name with the name itself, so an import local arrives here as its own leaf - and a require binding
  // with its call, which a position the value canon already followed (`readValues`) is itself
  function pureEntryOf(callee) {
    if (hasPureImports === false) return null;
    const bare = peelToBareExpr(callee);
    if (isMemberAccessNode(bare) && memberKeyName(bare) === 'default') {
      const object = unwrapRuntimeExpr(bare.object);
      if (object?.type !== 'Identifier') return null;
      const values = aliasedValues(aliasInit, object, new Set());
      const entries = new Set(values.map(value => {
        const source = inlineInteropCallSource(value, programNode);
        return pureImportSourceEntry(pureImportSubpath(source, packages));
      }));
      return values.length && entries.size === 1 && !entries.has(null) ? [...entries][0] : null;
    }
    if (bare?.type !== 'Identifier') {
      return pureImportSourceEntry(pureImportSubpath(requireCallSource(bare, undefined, programNode), packages));
    }
    // ... answered once per binding (`PURE_ENTRY_BY_BINDING`): every call through the name asks again, and what the
    // name holds grows with its writes. a name no declaration binds answers per occurrence
    const scopes = aliasReferenceScopes(aliasInit, bare);
    const key = scopes && aliasBindingKey(aliasInit, bare.name, scopes);
    let byBinding = PURE_ENTRY_BY_BINDING.get(aliasInit);
    if (key && byBinding?.has(key)) return byBinding.get(key);
    // the leaf an import local resolves to is itself; a require binding resolves to its call
    const entries = new Set(aliasedValues(aliasInit, bare, new Set()).map(leaf => {
      if (leaf?.type !== 'Identifier') {
        return pureImportSourceEntry(pureImportSubpath(requireCallSource(leaf, undefined, programNode), packages));
      }
      const leafScopes = aliasReferenceScopes(aliasInit, leaf) ?? referenceScopes.get(leaf) ?? [];
      const owner = declarations.resolve(leaf.name, leafScopes);
      return owner === programNode || owner === null ? pureImportEntryOfProgram(programNode, leaf.name, packages) : null;
    }));
    const entry = entries.size === 1 && !entries.has(null) ? [...entries][0] : null;
    if (key) {
      if (!byBinding) PURE_ENTRY_BY_BINDING.set(aliasInit, byBinding = new Map());
      byBinding.set(key, entry);
    }
    return entry;
  }
  function readsAreLocal(name, declaration) {
    return !bareReadRefs.has('eval') && !readsThrough.has(name) && !exportedCallableNames.has(name)
      && !programExposesDeclaration(programNode, declaration);
  }
  function assignedReads(owner, scopes) {
    if (!assignedMemberReads) {
      assignedMemberReads = new Map();
      for (const member of memberUses) {
        const root = unwrapRuntimeExpr(member.object);
        if (root?.type !== 'Identifier' || !callablePropertyWrites.has(root.name) || writeTargetRefs.has(root)) continue;
        const bound = aliasBindingKey(aliasInit, root.name, referenceScopes.get(root));
        let reads = assignedMemberReads.get(bound);
        if (!reads) assignedMemberReads.set(bound, reads = []);
        reads.push(member);
      }
    }
    return assignedMemberReads.get(aliasBindingKey(aliasInit, owner.name, scopes));
  }
  function onlyAssignedMemberRead(callee, owner, scopes) {
    const reads = assignedReads(owner, scopes);
    return reads?.length === 1 && reads[0] === callee;
  }
  // Select an own call method at the source call. The inherited invoker consumes the first argument as this.
  function assignedCallMethod(node, callee, owner, scopes, binding, writes) {
    const original = localCallableOf(owner.name, scopes, localCallables, { declarations }, binding);
    if (!FUNCTION_LIKE_NODE_TYPES.has(original?.type)) return null;
    const callableScope = sharedCallableScope();
    const path = callableScope.sourcePath(node);
    let inherited = true;
    const methods = new Set();
    for (const write of writes) {
      if (unwrapRuntimeExpr(write.target.object)?.name !== owner.name) continue;
      const name = memberKeyName(write.target) ?? (write.target.computed && censusResolveKey({ node: write.target.property }));
      if (name && name !== 'call') continue;
      if (noReassignmentReachesUsage({
        reassignmentNodes: [write.site],
        usagePath: path,
        bindingScopeNode: binding ?? programNode,
      })) continue;
      if (name === 'call' && (write.site.operator === '=' || write.site.operator === 'delete')
        && reassignmentDominatesUsage({ reassignmentNodes: [write.site], usagePath: path })) {
        inherited = false;
        methods.clear();
      }
      if (write.site.operator === 'delete') inherited = true;
      else methods.add(calleeFunctionOf(write.value, localCallables, callableScope));
    }
    if (!methods.size) return null;
    const position = nodePositionKey(callee) ?? callee;
    const open = bareReadRefs.has(owner.name) || exportedCallableNames.has(owner.name);
    if (!inherited && !open && methods.size === 1 && !methods.has(null)) {
      const [method] = methods;
      const returned = singleReturnBodyExpression(method.body);
      // A shared forwarder still identifies the returned argument, but that container can escape at its other calls.
      const forwards = returned?.type === 'Identifier' && method.params.some(param => param.name === returned.name);
      if (!forwards || onlyAssignedMemberRead(callee, owner, scopes)) {
        memberCallees.set(position, method);
        return method;
      }
    }
    const choices = [...methods].filter(Boolean).map(method => ({ method, offset: 0 }));
    if (inherited || open) choices.push({ method: original, offset: 1 });
    memberCallees.set(position, choices);
    callableScope.calleeValues.set(callee, null);
    return null;
  }
  function scopedPropertyWrites(name, binding) {
    const writes = callablePropertyWrites.get(name);
    if (!writes) return null;
    let grouped = callablePropertyScopes.get(writes);
    if (!grouped) {
      callablePropertyScopes.set(writes, grouped = new Map());
      for (const write of writes) {
        pushMultimap(grouped, resolveBindingOutsideBody(name, runtimeChainRoot(write.target), write.scopes), write);
      }
    }
    return grouped.get(binding);
  }
  // Select an installed call or apply at the invocation. Other private return forwarders
  // require a single unconditional installation and a single direct read.
  function assignedPropertyForwarder(node, callee) {
    if (!isMemberAccessNode(callee)) return null;
    const owner = unwrapRuntimeExpr(callee.object);
    if (owner?.type !== 'Identifier' || !callablePropertyWrites.has(owner.name)) return null;
    const scopes = referenceScopes.get(owner) ?? [];
    const binding = declarations.resolve(owner.name, scopes);
    const own = scopedPropertyWrites(owner.name, binding);
    if (!own?.length || writesPastCeiling(own)) return null;
    const key = memberKeyName(callee);
    if (key === 'call') return assignedCallMethod(node, callee, owner, scopes, binding, own);
    if (bareReadRefs.has(owner.name) || exportedCallableNames.has(owner.name)) return null;
    const [write] = own;
    const fn = unwrapRuntimeExpr(write.value);
    if (own.length !== 1 || key === null || memberKeyName(write.target) !== key
      || unwrapRuntimeExpr(write.target.object)?.type !== 'Identifier' || !FUNCTION_LIKE_NODE_TYPES.has(fn?.type)
      || fn.params.some(param => param.type !== 'Identifier')) return null;
    if (key === 'apply' && write.site.operator === '=') {
      const scope = sharedCallableScope();
      const bound = boundInvocation(heldOwner(owner, scope).owner, invokerIsMutated, ownInvoker);
      if (bound && !callablePropertyWrites.has(bound.callee?.name) && builtinCallee(bound.callee)
        && staticInstallDominates([write.site], scope.sourcePath(node))) {
        // This call enters the installed function. Only a genuine call in its body consumes the list.
        memberCallees.set(nodePositionKey(callee) ?? callee, fn);
        return fn;
      }
    }
    if (referenceScopes.get(node)?.some(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type))) return null;
    const returned = singleReturnBodyExpression(fn.body);
    const index = returned?.type === 'Identifier' ? fn.params.findIndex(param => param.name === returned.name) : -1;
    if (index < 0 || !paramReturnsTheValue(fn, index, referencesArguments(fn))) return null;
    const original = localCallableOf(owner.name, scopes, localCallables, { declarations }, binding);
    if (!FUNCTION_LIKE_NODE_TYPES.has(original?.type)) return null;
    const roots = RECORDED_MUTATION_ROOTS.get(programNode);
    if (!roots || roots.open || roots.names.has('Function') || roots.globalSlots.has('Function')) return null;
    programStatements ??= new Set(programNode.body);
    if (!programStatements.has(write.statement) || !(write.target.end < node.start)) return null;
    return onlyAssignedMemberRead(callee, owner, scopes) ? fn : null;
  }

  // An own method named call, apply or bind receives the source arguments directly.
  function ownInvoker(member, receiver, synthetic = false) {
    if (!synthetic && memberCallees.has(nodePositionKey(member) ?? member)
      && ['call', 'apply'].includes(memberKeyName(member))) return true;
    const scope = sharedCallableScope();
    const { owner } = heldOwner(peelCalleeValue(member.object), scope);
    if (synthetic) return owner?.type === 'ObjectExpression' || CLASS_NODE_TYPES.has(owner?.type);
    // A literal is not callable. Its stored Function.prototype.call can still invoke a borrowed receiver.
    if (owner?.type === 'ObjectExpression' && (!receiver || heldOwner(peelCalleeValue(receiver), scope).owner === owner)) return true;
    return (owner?.type === 'ObjectExpression' || CLASS_NODE_TYPES.has(owner?.type)) && !!calleeFunctionOf(member, localCallables, scope);
  }

  function invokerIsMutated(owner, key = null) {
    const [root, slot = null] = owner.split('.', 2);
    const writes = callablePropertyWrites.get(root);
    if (!writes) return false;
    const cacheKey = walked ? `${ owner }:${ key ?? '*' }` : null;
    if (cacheKey && invokerMutationCache?.has(cacheKey)) return invokerMutationCache.get(cacheKey);
    const mutatedInvoker = writes.some(({ target, scopes }) => {
      if (declarations.declares(root, scopes)) return false;
      const { keys } = memberChainKeys(target, member => member.computed
        ? computedKeyStaticName(member.property) : memberKeyName(member));
      if (slot) {
        if (keys[0] !== null && keys[0] !== slot) return false;
        return keys.length === 1 || keys.length === 2 && (key === null || keys[1] === null || keys[1] === key);
      }
      return keys.length === 1 && (key === null || keys[0] === null || keys[0] === key);
    });
    if (cacheKey) (invokerMutationCache ??= new Map()).set(cacheKey, mutatedInvoker);
    return mutatedInvoker;
  }

  // Resolve a plain identifier to a write-free hoisted apply-forwarder declaration without
  // touching `calleeFunctionOf` / `openedBy`, so speculative pairing never primes owner openness.
  function censusApplyForwarder(target) {
    if (target?.type !== 'Identifier' || !localCallables.has(target.name)) return false;
    const scopes = referenceScopes.get(target) ?? [];
    const owner = declarations.resolve(target.name, scopes);
    return owner !== undefined && applyForwarders.has(localCallableOf(target.name, scopes, localCallables, { declarations }, owner));
  }
  function boundMutatorPrefix(args, remaining, assignTarget) {
    if (assignTarget !== undefined) {
      const kept = args.filter(arg => {
        if (!assignTarget) {
          assignTarget = arg?.type !== 'SpreadElement';
          return true;
        }
        // Only nonempty strings contribute enumerable keys among the primitive literals.
        const value = unwrapRuntimeExpr(arg);
        if (value?.type === 'ObjectExpression') return value.properties.length;
        return !isQuietLiteralOperand(value) || value.type !== 'BigIntLiteral' && typeof value.value === 'string' && !!value.value.length;
      });
      return { args: kept.length < args.length ? kept : args, remaining, assignTarget };
    }
    if (remaining === Infinity) return { args, remaining };
    let end = 0;
    while (end < args.length && remaining) {
      if (args[end++]?.type !== 'SpreadElement') remaining--;
    }
    return { args: end < args.length ? args.slice(0, end) : args, remaining };
  }
  // A saved bind keeps its original receiver. Cache the binding chain per initializer; each
  // additional bind contributes only its arguments, in capture order, to the eventual call.
  const storedBuiltinBinds = new WeakMap();
  function storedBuiltinBind(reference) {
    if (reference?.type !== 'Identifier' || !aliasInit.has(reference.name)) return null;
    let binding;
    let pending;
    while (reference) {
      const held = reference.type === 'Identifier' ? heldOwner(reference, sharedCallableScope()).owner : reference;
      if (!isCallShape(held)) break;
      if (storedBuiltinBinds.has(held)) {
        binding = storedBuiltinBinds.get(held);
        break;
      }
      storedBuiltinBinds.set(held, null);
      const bound = boundInvocation(held, invokerIsMutated, ownInvoker);
      if (!bound || bound.argsUnknown) break;
      // Pair a potential Reflect.apply again after closed callers have supplied the receiver.
      const builtin = builtinCallee(bound.callee);
      const member = bound.callee?.type === 'Identifier' ? heldOwner(bound.callee, sharedCallableScope()).owner : bound.callee;
      const key = isMemberAccessNode(member) && staticMemberKeyName(member);
      if (builtin || key === 'apply' || REFLECT_MUTATORS.has(key) || OBJECT_MUTATORS.has(key)) {
        // Cap only the candidate builtin call. Its user-defined alternative keeps the original pairing.
        // A spread contributes no guaranteed positions; Object.assign consumes each source with keys.
        const method = builtin?.method ?? key;
        const limit = method === 'apply' ? 3
          : method !== 'assign' && (REFLECT_MUTATORS.has(method) || OBJECT_MUTATORS.has(method)) ? 4 : Infinity;
        const assignTarget = builtin?.namespace === 'Object' && method === 'assign' ? false : undefined;
        const prefix = boundMutatorPrefix(bound.args, limit, assignTarget);
        let callee = held;
        if (key === 'apply' && member !== bound.callee) callee = { ...held, callee: { ...peelToBareExpr(held.callee), object: member } };
        if (prefix.args !== bound.args) callee = { ...callee, arguments: [bound.thisArg, ...prefix.args] };
        binding = { callee, remaining: prefix.remaining, assignTarget: prefix.assignTarget };
        storedBuiltinBinds.set(held, binding);
        break;
      }
      (pending ??= []).push([held, bound.args]);
      reference = bound.callee;
    }
    while (binding && pending?.length) {
      const [held, args] = pending.pop();
      if (args.length && binding.remaining) {
        const prefix = boundMutatorPrefix(args, binding.remaining, binding.assignTarget);
        if (prefix.args.length) binding = { callee: binding.callee, inner: binding, ...prefix };
      }
      storedBuiltinBinds.set(held, binding);
    }
    return binding;
  }
  function storedMutatorInvocation(pairing, options) {
    if (pairing.argsUnknown && pairing.arrayLike?.type !== 'Identifier') return null;
    const binding = storedBuiltinBind(pairing.callee);
    if (!binding) return null;
    let args = mutatorArgumentList(pairing);
    if (binding.inner) {
      const lists = [args];
      for (let part = binding; part.inner; part = part.inner) lists.push(part.args);
      args = lists.toReversed().flat();
    }
    const applied = callPairing({ type: 'CallExpression', callee: binding.callee, arguments: args }, programNode, options);
    const member = !applied.argsUnknown && applied.callee && (builtinCallee(applied.callee) || options.isPossibleMutator?.(applied.callee));
    if (!isBuiltinMutator(member)) return null;
    return member.possible ? { ...pairing, resolvedMutator: { ...member, args: applied.args } } : { ...applied, resolvedMutator: member };
  }
  // A top-level function in a classic script can be replaced before a later call.
  function localForwarder(call) {
    if (!programTopLevelIsRealm(programNode)) return true;
    const { callee } = callPairing(call, programNode, invokerOptions);
    const owner = callee?.type === 'Identifier' && declarations.resolve(callee.name, referenceScopes.get(callee) ?? []);
    return !!owner && owner !== programNode;
  }
  // The local resolver and the later scoped pass read the same admitted invocation.
  function rememberPairing(node, pairing) {
    const receiver = unwrapRuntimeExpr(pairing.thisArg);
    if (receiver?.type === 'Identifier') receiverBorrows.set(receiver, node);
    // The hoisted apply-forwarder invokes its first argument just as f.apply(...) would.
    if (pairing.viaForwarder && pairing.callee?.type === 'Identifier' && localForwarder(node)) {
      invokingCalls.set(pairing.callee, node);
    }
    pairings.set(node, pairing);
    CENSUS_PAIRINGS.set(node, pairing);
    return pairing;
  }
  const invokerOptions = {
    nameIsShadowed: (name, reference) => declarations.declares(name, referenceScopes.get(reference) ?? []),
    staticIsMutated: invokerIsMutated,
    getCalleeEntry: pureEntryOf,
    ownInvoker,
  };
  let unresolvedInvocations;
  function invocationOf(node, isReflectApply) {
    let pairing = pairings.get(node);
    if (pairing === undefined || isReflectApply) {
      const callee = peelToBareExpr(node.callee);
      const forwarder = assignedPropertyForwarder(node, callee);
      function afterCallers() {
        (unresolvedInvocations ??= new WeakSet()).add(node);
        return false;
      }
      const options = {
        ...invokerOptions,
        isApplyForwarder: applyForwarders ? censusApplyForwarder : null,
        isPossibleMutator: isReflectApply ? possibleMutator : afterCallers,
        isReflectApply: isReflectApply ?? afterCallers,
      };
      let invocation = forwarder ? { ...node, callee: forwarder } : node;
      if (node.arguments?.[0]?.type === 'SpreadElement'
        && (isMemberAccessNode(callee) && memberKeyName(callee) === 'apply' || pureEntryOf(callee) === 'reflect/apply')) {
        const ref = unwrapRuntimeExpr(node.arguments[0].argument);
        const held = ref?.type === 'Identifier' && heldOwner(ref, sharedCallableScope());
        if (held?.owner?.type === 'ArrayExpression' && held.links.length === 1 && !held.owner.elements.length
          && bareReadRefs.get(ref.name)?.every(read => read === ref) && !readsThrough.has(ref.name)
          && !callablePropertyWrites.has(ref.name) && ordinaryArrayIteration(programNode, false)) {
          invocation = { ...invocation, arguments: node.arguments.slice(1) };
        }
      }
      pairing = callPairing(invocation, programNode, options);
      if (hasBind && node.type !== 'NewExpression') pairing = storedMutatorInvocation(pairing, options) ?? pairing;
      // Census consumers pair a complete value list, not raw argument paths. Expand known
      // literal spreads once here; an opaque spread keeps the existing positional bail.
      if (!pairing.argsUnknown && pairing.args.some(argument => argument?.type === 'SpreadElement')) {
        const args = positionalElements(pairing.args, invokerIsMutated);
        if (args) pairing = { ...pairing, args };
      }
      if (!isReflectApply) {
        rememberPairing(node, pairing);
      }
    }
    return pairing;
  }

  // An intact invoker can establish that a call ran the target's body. A callable
  // handed out or written through can have its own call/apply and skip that body.
  function maySkipInvokedBody(call, pairing) {
    const member = peelToBareExpr(invocationCalleeOf(call));
    if (member === pairing.callee) return false;
    if (isMemberAccessNode(member)) {
      const receiver = peelToBareExpr(member.object);
      if (receiver !== pairing.callee) return receiver?.name !== 'Reflect' || memberKeyName(member) !== 'apply'
        || peelToBareExpr(call.arguments?.[0]) !== pairing.callee;
    } else if (invokingCalls.get(pairing.callee) !== call && boundInvocation(member)?.callee !== pairing.callee) return true;
    if (pairing.callee?.type !== 'Identifier') return true;
    const { links } = heldOwner(pairing.callee, sharedCallableScope());
    return !links.length || links.some(([name, owner]) => openedBy('invoker', name, owner) || openedBy('write', name, owner));
  }

  // A definite store must use the pristine mutator and effect-free arguments. Reuse its
  // installed-value decoder; Reflect's separate target must be fresh and empty here.
  function definiteCallWrites(node) {
    const store = builtinCallees.get(node);
    if (!store || spineHasOptionalHop(node)
      || mayHaveSideEffects(node.callee) || node.arguments.some(mayHaveSideEffects)) return null;
    const { namespace, method, args } = store;
    if (method === 'set' && args.length >= 4) {
      const target = unwrapRuntimeExpr(args[0]);
      if (target?.type !== 'ObjectExpression' || target.properties.length) return null;
    }
    const entries = mutatorInstalledValues(namespace, method, args, { definite: true });
    // The empty target still inherits Object.prototype's legacy __proto__ setter.
    return entries.length && entries.every(entry => entry.key !== null && entry.value
      && !(namespace === 'Reflect' && method === 'set' && args.length >= 4 && entry.key === '__proto__'))
      ? entries.map(entry => ({
        ...entry,
        namespace,
        setsValue: method === 'set' || method === 'assign',
        invoked: invocationOf(node).callee !== peelToBareExpr(node.callee),
        prototypeTarget: namespace === 'Reflect' && method === 'set' && args.length >= 4,
      })) : null;
  }

  // The same ordered parameter-write summary serves replacement and ignored-setter proofs.
  function returnedWriteSummary(callee) {
    let summary = returnedWriteSummaries.get(callee);
    if (summary === undefined) {
      summary = null;
      const returned = unwrapRuntimeExpr(callee.body?.body?.at(-1)?.argument);
      const params = dropLeadingThisParam(callee.params ?? []);
      const index = returned?.type === 'Identifier' ? params.findIndex(param => param.name === returned.name) : -1;
      if (index >= 0) {
        const uses = parameterMemberUses(callee, index, referencesArguments(callee), false, true, {
          callWrites: definiteCallWrites,
          aliasDeclaration: declaration => {
            return declaration.kind === 'const' && declaration.declarations.every(item => {
              const known = builtinCallee(item.init);
              return item.id.type === 'Identifier' && params.every(param => param.name !== item.id.name)
                && !mayHaveSideEffects(item.init) && known && hasOwnStaticDefinition(known.namespace, known.method);
            });
          },
        });
        if (uses?.writes.length) summary = { index, writes: uses.writes, mutators: new Set(uses.writes.flatMap(write => write.namespace
          ? [write.namespace, ...write.prototypeTarget ? ['Object'] : [], ...write.invoked ? ['Reflect', 'Function'] : []] : [])) };
      }
      returnedWriteSummaries.set(callee, summary);
    }
    if (!summary) return null;
    const roots = RECORDED_MUTATION_ROOTS.get(programNode);
    return summary.mutators.size && (!roots || roots.open
      || [...summary.mutators].some(name => roots.names.has(name) || roots.globalSlots.has(name))) ? null : summary;
  }

  // Only receiver candidates use this transfer: the call and its writes remain in the
  // source, and constructor escapes still use the complete graph. Summaries are per callee;
  // fresh argument slots are checked per call so frozen/aliased targets cannot inherit proof.
  function returnedWriteValue(rawCall, key) {
    if (key === null) return null;
    const call = unwrapRuntimeExpr(rawCall);
    const callee = callCallees.get(call);
    if (!callee || call.type !== 'CallExpression' || spineHasOptionalHop(call)) return null;
    const cached = returnedWriteValues.get(call);
    if (cached) return cached.get(key) ?? null;
    const summary = returnedWriteSummary(callee);
    if (!summary) return null;
    const pairing = invocationOf(call);
    if (pairing.argsUnknown) return null;
    // Reuse the completed mutation census, including writes through realm/namespace aliases.
    // An escape-only census can keep candidates, but cannot certify a pristine mutator.
    const roots = RECORDED_MUTATION_ROOTS.get(programNode);
    if (pairing.callee !== peelToBareExpr(call.callee) && (!roots || roots.open
      || callablePropertyWrites.has(pairing.callee?.name)
      || ['Reflect', 'Function', pairing.callee?.name].some(name => roots.names.has(name) || roots.globalSlots.has(name)))) return null;
    returnedWriteValues.set(call, new Map());
    const source = peelReceiverSequenceTail(pairing.args[summary.index]);
    if ((source?.type !== 'ObjectExpression' && source?.type !== 'ArrayExpression')
      || literalHasUnnameableSlot(source)) return null;
    const values = new Map();
    for (const write of summary.writes) {
      if (containerSlotValues(source, write.key, true, literalSlotMembers).length !== 1) return null;
      values.set(write.key, write.value);
    }
    returnedWriteValues.set(call, values);
    return values.get(key) ?? null;
  }
  // An explicit receiver can borrow a method from another literal or a saved method reference.
  // Only that receiver can acquire the replacement. Its bare argument opens the ordinary callee
  // proof, so retain the possible target for the open-method census below.
  let borrowedWriterSlots;
  function recordInvokedReceiver(call, pairing, scope) {
    invokedReceivers.add(pairing.thisArg);
    const receiver = heldOwner(peelCalleeValue(pairing.thisArg), scope).owner;
    if (receiver?.type !== 'ObjectExpression') return;
    const target = heldOwner(pairing.callee, scope).owner;
    const donor = isMemberAccessNode(target) && heldOwner(peelCalleeValue(target.object), scope).owner;
    const key = donor?.type === 'ObjectExpression' ? staticMemberKeyName(target) : null;
    if (key === null) return;
    const method = objectLiteralSlotMember(donor, key, null, literalSlotMembers);
    if (!method || method.kind === 'get' || method.kind === 'set') return;
    for (const fn of memberSlotValues(method)) {
      const body = heldOwner(fn, scope).owner;
      if (body?.generator || body?.type === 'ArrowFunctionExpression') continue;
      const store = literalMethodStores(body)?.[0];
      if (!store || !FN_NODE_TYPES.has(store.value.type)) continue;
      const path = scope.sourcePath(call);
      if (literalGuardSkips(path) || ownBorrowSkipsMethod(call, path, donor, target, fn)) continue;
      borrowedWriterSlots ??= new WeakMap();
      let slots = borrowedWriterSlots.get(receiver);
      if (!slots) borrowedWriterSlots.set(receiver, slots = new Map());
      let writes = slots.get(store.key);
      if (!writes) slots.set(store.key, writes = { calls: [], values: new Set() });
      writes.calls.push(call);
      writes.values.add(store.value);
    }
  }
  const literalCopySources = [];
  let literalReads;
  let liveLiteralSites;
  let indexGetterReads;
  // Only reading an accessor or invoking a method lets it change its literal through this.
  // Build this index on the first uncertain method, after the census has collected every use.
  function literalMethodUses(container, key, accessor) {
    if (!literalReads) {
      literalReads = new WeakMap();
      const scope = sharedCallableScope();
      const supplied = new Map();
      const owners = new Map();
      const reachable = new WeakMap();
      const checkedBlocks = new WeakSet();
      const skipped = new WeakSet();
      const callerAnswers = new WeakMap();
      function mayInvoke(path, parameter, depth, body = false) {
        const fn = path.node;
        const iteratorBody = body && fn.generator;
        const identity = iteratorBody ? fn.body : parameter ?? fn;
        if (callerAnswers.has(identity)) return callerAnswers.get(identity);
        // A recursive reference or an unaccounted caller keeps the invocation possible.
        callerAnswers.set(identity, true);
        const holder = peelTransparentExprAncestorPath(path).parentPath;
        const host = holder?.node;
        const name = fn.type === 'FunctionDeclaration' ? fn.id?.name
          : host?.type === 'VariableDeclarator' && unwrapRuntimeExpr(host.init) === fn && host.id.name;
        const index = parameter && argIndexForParam(fn.params, fn.params.indexOf(parameter));
        function selectsDefault(callPath) {
          const call = callPath?.node;
          if (iteratorBody && assignmentValueDiscarded(callPath)) return false;
          if (!parameter || !isCallShape(call)) return true;
          const { args, argsUnknown } = censusCallPairing(call);
          if (argsUnknown) return true;
          for (let at = 0; at <= index && at < args.length; at++) if (args[at]?.type === 'SpreadElement') return true;
          const arg = peelCalleeValue(args[index]);
          return !arg || !PRIMITIVE_LITERAL_TYPES.has(arg.type) && !CENSUS_CONTAINER_TYPES.has(arg.type) && !FN_NODE_TYPES.has(arg.type);
        }
        let possible = true;
        if (name && readsAreLocal(name, fn.type === 'FunctionDeclaration' ? path : holder)) {
          possible = !!bareReadRefs.get(name)?.some(ref => {
            if (!canRun(ref, depth + 1)) return false;
            if (!parameter && !iteratorBody) return true;
            const owner = peelTransparentExprAncestorPath(scope.sourcePath(ref))?.parentPath;
            return !isCallShape(owner?.node) || peelCalleeValue(owner.node.callee) !== ref || selectsDefault(owner);
          });
        } else if (isCallShape(host) && peelCalleeValue(host.callee) === fn) possible = selectsDefault(holder);
        callerAnswers.set(identity, possible);
        return possible;
      }
      function followsExit(block, statement) {
        if (!checkedBlocks.has(block)) {
          checkedBlocks.add(block);
          let exits = false;
          for (const step of block.body) {
            if (exits) {
              // A function declaration can be called before its textual position.
              if (step.type !== 'FunctionDeclaration') skipped.add(step);
            } else {
              exits = statementExits(step);
            }
          }
        }
        return skipped.has(statement);
      }
      // Case tests stop at the first match. Bodies then fall through independently of their labels.
      function switchSkips(host, clause, child) {
        if (!checkedBlocks.has(host)) {
          checkedBlocks.add(host);
          const value = guardLiteralValue(unwrapRuntimeExpr(host.discriminant));
          if (value === undefined) return false;
          let match, fallback;
          for (const branch of host.cases) {
            if (!branch.test) fallback = branch;
            else {
              const test = guardLiteralValue(unwrapRuntimeExpr(branch.test));
              if (test === undefined) return false;
              if (test !== value) continue;
              match = branch;
              break;
            }
          }
          let pastMatch = false;
          let active = false;
          for (const branch of host.cases) {
            if (pastMatch && branch.test) skipped.add(branch.test);
            pastMatch ||= branch === match;
            active ||= branch === (match ?? fallback);
            if (!active) skipped.add(branch);
            else active = canFallThrough(branch);
          }
        }
        return skipped.has(clause.test === child ? child : clause);
      }
      function absentCallee(callee) {
        const { owner, links } = heldOwner(callee, scope);
        if (links.length && bareReadRefs.has('eval')) return false;
        if (isNullLiteralNode(owner) || isVoidExpression(owner)) {
          // A supplied parameter can override its nullish default.
          return links.every(([name, binding]) => !binding?.params?.some(param => patternBindsName(param, name)));
        }
        if (callee?.type !== 'Identifier' || owner || programTopLevelIsRealm(programNode)) return false;
        const scopes = aliasReferenceScopes(aliasInit, callee) ?? [];
        return !!uninitializedDeclarator(callee.name, scopes) && !aliasEntriesInScope(aliasInit, callee.name, scopes).length;
      }
      function readsSetterOnly(prop) {
        const literal = prop.parentPath;
        if (literal?.node.type !== 'ObjectExpression') return false;
        const receiver = peelTransparentExprAncestorPath(literal);
        const read = receiver.parentPath;
        if (!isMemberAccessNode(read?.node) || read.node.object !== receiver.node) return false;
        const slotKey = memberKeyName(read.node);
        const readOuter = climbTransparentWrapperPath(read);
        return slotKey !== null && slotKey === foldedPropertyKeyName(prop.node)
          && objectLiteralSlotMember(literal.node, slotKey, 'set', literalSlotMembers) === prop.node
          && literal.node.properties.every(slot => slot.kind !== 'get' || (foldedPropertyKeyName(slot) ?? slotKey) !== slotKey)
          && !isMemberMutationContext(readOuter.node, readOuter.parentPath?.node, readOuter.parentPath?.parentPath?.node);
      }
      function canRun(node, depth = 0) {
        if (!node || depth > ALIAS_CHAIN_DEPTH) return true;
        if (reachable.has(node)) return reachable.get(node);
        reachable.set(node, true);
        const path = scope.sourcePath(node);
        let runs = !literalGuardSkips(path);
        for (let step = path; runs && step?.parentPath; step = step.parentPath) {
          const parent = step.parentPath;
          if (parent.node.type === 'BlockStatement' && followsExit(parent.node, step.node)) runs = false;
          else if (parent.node.kind === 'set' && (parent.node.value === step.node || parent.node.body === step.node)) {
            runs = !readsSetterOnly(parent);
          } else if (parent.node.optional && isCallShape(parent.node) && step.node !== parent.node.callee) {
            runs = !absentCallee(peelCalleeValue(parent.node.callee));
          } else if (parent.node.type === 'SwitchCase') runs = !switchSkips(parent.parentPath.node, parent.node, step.node);
          else if (parent.node.type === 'AssignmentPattern' && parent.node.right === step.node && parent.parentPath?.node.params) {
            runs = mayInvoke(parent.parentPath, parent.node, depth);
          } else if (parent.node.type === 'FunctionDeclaration' || FN_NODE_TYPES.has(parent.node.type)) {
            runs = mayInvoke(parent, null, depth, parent.node.body === step.node);
          }
        }
        reachable.set(node, runs);
        return runs;
      }
      let resumeWrites;
      function generatorMethodWritten(method) {
        if (!resumeWrites) {
          resumeWrites = new Set(unrootedKeys);
          for (const { keys } of slotWrites) if (keys) resumeWrites.add(keys.at(-1));
          // Callee resolution asks this question before explicit stores are filed in slotWrites.
          for (const call of callNodes) {
            const pairing = invocationOf(call);
            const store = builtinCallee(pairing.callee);
            if (!isBuiltinMutator(store)) continue;
            for (const entry of mutatorInstalledValues(store.namespace, store.method, pairing.args)) resumeWrites.add(entry.key);
          }
        }
        return resumeWrites.has(method) || resumeWrites.has('*') || resumeWrites.has(null);
      }
      // A fresh generator can run only the segment its caller requests. An async
      // getter past an unconditional await cannot run before the next synchronous statement.
      scope.getterWaitsForResume = (site, readPath) => {
        const path = scope.sourcePath(site);
        const host = findEnclosingFunctionLikePath(path);
        const fn = host?.node;
        if ((!fn?.async && !fn?.generator) || !nodeRangeContains(fn.body, site) || !fn.id || fn.type !== 'FunctionDeclaration'
          || !readsAreLocal(fn.id.name, host)) return false;
        const refs = bareReadRefs.get(fn.id.name);
        if (!refs?.length || writesPastCeiling(refs)) return false;
        const pause = fn.generator ? 'YieldExpression' : 'AwaitExpression';
        function suspends(statement) {
          return statement?.expression?.type === pause && !statement.expression.delegate
            || statement?.type === 'BlockStatement' && statement.body.some(suspends);
        }
        let delayed = false;
        for (let step = path; step?.parentPath && step.node !== fn; step = step.parentPath) {
          const block = step.parentPath.node;
          if (block.type !== 'BlockStatement') continue;
          for (const statement of block.body) {
            if (statement === step.node) break;
            if (suspends(statement)) delayed = true;
          }
        }
        const read = readPath.parentPath?.parentPath;
        for (const ref of refs) {
          const call = scope.sourcePath(ref)?.parentPath;
          if (!isCallShape(call?.node) || call.node.callee !== ref) return false;
          if (fn.generator) {
            const member = call.parentPath;
            const method = isMemberAccessNode(member?.node) && memberKeyName(member.node);
            const invoke = member?.parentPath;
            if ((!delayed || method !== 'next') && method !== 'throw' && method !== 'return'
              || !isCallShape(invoke?.node) || invoke.node.callee !== member.node
              || invoke.node.arguments.some(arg => arg.type === 'SpreadElement')
              || generatorMethodWritten(method)) return false;
          } else {
            const start = call.parentPath;
            const list = statementListOf(start?.parentPath?.node);
            if (!delayed || start?.node.expression !== call.node || !list || start.parentPath.node !== programNode
              || start.parentPath.node !== read?.parentPath?.node
              || list[childSpanOwnerIndex(list, start.node) + 1] !== read.node) return false;
          }
        }
        return true;
      };
      function patternCanRun(pair) {
        const [pattern, source] = pair;
        if (!canRun(pattern)) return false;
        const parent = scope.sourcePath(pattern)?.parentPath;
        return parent?.node.type !== 'AssignmentPattern' || parent.node.right !== source || !parent.parentPath?.node.params
          || mayInvoke(parent.parentPath, parent.node, 0);
      }
      const liveLists = new WeakMap();
      liveLiteralSites = sites => {
        if (!sites) return null;
        if (!liveLists.has(sites)) {
          const live = [];
          for (const site of sites) {
            if (Array.isArray(site)) {
              if (patternCanRun(site)) live.push(site[0]);
            } else if (canRun(site)) live.push(site);
          }
          liveLists.set(sites, live.length ? live : null);
        }
        return liveLists.get(sites);
      };
      function usesOf(root) {
        let owner = root;
        if (root?.type === 'Identifier') {
          if (!aliasInit.has(root.name)) return null;
          // Distinct reads of a binding share its alias chain within this index.
          const binding = aliasBindingKey(aliasInit, root.name, referenceScopes.get(root) ?? []);
          owner = owners.get(binding);
          if (owner === undefined) owners.set(binding, owner = heldOwner(root, scope).owner);
        }
        if (owner?.type !== 'ObjectExpression') return null;
        let uses = literalReads.get(owner);
        if (!uses) literalReads.set(owner, uses = { reads: new Map(), calls: new Map() });
        return uses;
      }
      function inputOf(fn, param, index) {
        const binding = param.name ?? param;
        let inputs = supplied.get(binding);
        if (!inputs) supplied.set(binding, inputs = new Map());
        if (!inputs.has(fn)) {
          const writes = param.type === 'Identifier' && aliasInit.get(param.name);
          const dropped = writes && entryOwnerIndex(writes).byOwner.has(fn)
            && paramDropsTheValue(fn, argIndexForParam(fn.params, index), referencesArguments(fn));
          inputs.set(fn, dropped ? null : {
            pattern: param.properties && new Set(param.properties.map(foldedPropertyKeyName)),
            reads: new Map(),
            calls: new Map(),
          });
        }
        return inputs.get(fn);
      }
      function supply(fn, index, arg, site) {
        let param = fn.params[index];
        let value = peelCalleeValue(arg);
        if (param.type === 'AssignmentPattern') {
          const useDefault = !value || isVoidExpression(value)
            || isBareUndefinedIdentifier(value) && !declarations.resolve(value.name, referenceScopes.get(value) ?? []);
          if (useDefault) value = peelCalleeValue(param.right);
          param = param.left;
        }
        if (param.type !== 'Identifier' && param.type !== 'ObjectPattern') return;
        let uses = usesOf(value);
        if (!uses && value?.type === 'Identifier') {
          const owner = declarations.resolve(value.name, referenceScopes.get(value) ?? []);
          const at = owner?.params?.findIndex(node => (node.left ?? node).name === value.name) ?? -1;
          if (at !== -1) uses = inputOf(owner, owner.params[at].left ?? owner.params[at], at);
        }
        if (!uses) return;
        const input = inputOf(fn, param, index);
        if (input) pushMultimap(uses.inputs ??= new Map(), input, site);
      }
      function indexCalls() {
        const shortestCalls = new Map();
        for (const node of callNodes) {
          const { callee, args, argsUnknown } = censusCallPairing(node);
          const fn = FUNCTION_LIKE_NODE_TYPES.has(callee?.type) ? callee : callee?.type === 'Identifier'
            && localCallableOf(callee.name, referenceScopes.get(callee), localCallables, scope);
          if (!fn?.params || argsUnknown) continue;
          const offset = hasLeadingThisParam(fn.params) ? 1 : 0;
          let index = 0;
          for (; index < args.length && index + offset < fn.params.length; index++) {
            if (args[index]?.type === 'SpreadElement') break;
            supply(fn, index + offset, args[index], node);
          }
          const omitted = index + offset;
          if (index === args.length && omitted < fn.params.length) {
            let defaults = shortestCalls.get(fn);
            if (!defaults) {
              const last = fn.params.findLastIndex(param => param.type === 'AssignmentPattern' && usesOf(peelCalleeValue(param.right)));
              shortestCalls.set(fn, defaults = { first: Infinity, last });
            }
            if (omitted <= defaults.last && omitted < defaults.first && canRun(node)) defaults.first = omitted;
          }
        }
        // Omitted arguments run the same defaults at every call of this arity. Inspect that suffix once per function.
        for (const [fn, { first, last }] of shortestCalls) {
          for (let index = first; index <= last; index++) {
            if (fn.params[index].type === 'AssignmentPattern') supply(fn, index);
          }
        }
      }
      indexCalls();
      function observe(source, name, site, kind) {
        const root = peelCalleeValue(source);
        const direct = usesOf(root);
        const inputs = root?.type === 'Identifier' && supplied.get(root.name);
        const input = inputs && inputs.get(declarations.resolve(root.name, referenceScopes.get(root) ?? []));
        if (direct) pushMultimap(direct[kind], name, site);
        if (input) pushMultimap(input[kind], name, site);
      }
      for (const member of memberUses) {
        const call = invokingCalls.get(member);
        if (call && !writeTargetRefs.has(member)) observe(member.object, staticMemberKeyName(member), call, 'calls');
      }
      // Only an accessor can run on an ordinary Get, including copies and destructuring.
      indexGetterReads = () => {
        indexGetterReads = null;
        for (const node of callNodes) {
          const { callee, args } = censusCallPairing(node);
          if (args.length < 2) continue;
          const builtin = builtinCallee(callee);
          if (builtin?.namespace === 'Object' && builtin.method === 'assign') {
            for (let index = 1; index < args.length; index++) literalCopySources.push(args[index]);
          }
        }
        for (const source of literalCopySources) observe(source, null, source, 'reads');
        literalCopySources.length = 0;
        for (const member of memberUses) {
          if (!writeTargetRefs.has(member)) observe(member.object, staticMemberKeyName(member), member, 'reads');
        }
        for (const pair of retainedPatterns) {
          const [pattern, source] = pair;
          const slotReceivers = new Map();
          const rest = [];
          const opaqueKeys = [];
          patternReceiverSlotNodes(pattern, source, null, {
            includeBindings: true,
            includeNestedReceivers: true,
            preservesBody: true,
            slotReceivers,
            restSources: rest,
            opaqueKeys,
          });
          for (const [slot, receivers] of slotReceivers) {
            for (const receiver of receivers) observe(receiver, foldedPropertyKeyName(slot), pair, 'reads');
          }
          for (const receiver of rest) observe(receiver, null, pair, 'reads');
          for (const { receiver } of opaqueKeys) observe(receiver, null, pair, 'reads');
        }
      };
    }
    if (accessor) indexGetterReads?.();
    const uses = literalReads.get(container);
    if (!uses) return null;
    function observed(index) {
      if (key === null) {
        for (const sites of index.values()) if (liveLiteralSites(sites)) return true;
        return false;
      }
      return !!liveLiteralSites(index.get(null)) || liveLiteralSites(index.get(key));
    }
    if (uses.inputs) {
      const reachable = new Set([uses]);
      for (const source of reachable) {
        const { inputs } = source;
        if (inputs) for (const [input, sites] of inputs) {
          if (reachable.has(input) || !liveLiteralSites(sites)) continue;
          const pattern = accessor && input.pattern;
          if ((pattern && (key === null ? pattern.size : pattern.has(key) || pattern.has(null)))
            || observed(accessor ? input.reads : input.calls)) return true;
          reachable.add(input);
        }
      }
    }
    return observed(accessor ? uses.reads : uses.calls);
  }

  // the scope facts every callee resolution after the walk reads, ONE bag built on the first ask:
  // the accountability decision below is answered once, so both of its readers must resolve names
  // through the same facts - a reader resolving on names alone lets a namesake in another scope (a
  // foreign parameter spelled like a local function) open the caller set of a callee it never touches
  let callableScopeFacts = null;
  function sharedCallableScope() {
    callableScopeFacts ??= {
      declarations,
      referenceScopes,
      nonCalleeNameUses,
      callablePropertyWrites,
      aliases: aliasInit,
      openedBinding,
      openedOnlyByWrites,
      written,
      thisReaders,
      exposedThis,
      literalMethodUses,
      sourcePath: node => syntheticNodeAncestry(programNode, node, censusPaths ??= new Map()),
      replaceableMethods: new WeakMap(),
      literalSlotMembers,
      containerThis: new WeakMap(),
      heldOwners: new WeakMap(),
      classStaticChains: new Map(),
      openedByWrite: (name, owner) => openedBy('write', name, owner),
      chainedLiteralOpened,
      calleeValues: new WeakMap(),
      memberCallees,
      parameterSources,
      closedParameterHosts,
      parameterCallSites: new WeakMap(),
    };
    return callableScopeFacts;
  }
  // is the binding `owner` declares under `name` OPENED - by a READ, bare or through a key the census
  // cannot name, or by a WRITE through a member? a name alone covers every namesake in the
  // file; this answers for the one binding, each reference of a queried name resolved through the completed
  // declarations once. a reference whose chain the census never recorded resolves to nothing and
  // opens every binding of the name - the widening side. a read binding an ALIAS (`const A = K`) hands
  // the binding to that alias alone, so whatever opens the alias opens it
  const openingsByName = new Map();
  const activeBorrows = new Set();
  // ... answered once per kind, name and owner: the openings are complete when first asked, and a binding many
  // aliases hold is asked at every call through one of them, each ask walking all of its aliases again
  const openedAnswers = Object.create(null);
  function openedBy(kind, name, owner) {
    const answers = openedAnswers[kind] ??= new Map();
    let byOwner = answers.get(name);
    if (!byOwner) answers.set(name, byOwner = new Map());
    if (!byOwner.has(owner)) byOwner.set(owner, kind === 'statics'
      ? classStaticsHandedOut(name, owner) : openedThrough(kind, name, owner, new Set()));
    return byOwner.get(owner);
  }
  // Passing the owner back to its own method does not expose it if that method ignores this.
  function unusedBorrowReceiver(ref) {
    if (activeBorrows.has(ref)) return false;
    const call = receiverBorrows.get(ref);
    if (!call) return false;
    const scope = sharedCallableScope();
    const pairing = pairings.get(call);
    if (unwrapRuntimeExpr(pairing?.thisArg) !== ref) return false;
    const { owner } = heldOwner(ref, scope);
    const { owner: target, links } = heldOwner(pairing.callee, scope);
    if (!isMemberAccessNode(target) || heldOwner(peelCalleeValue(target.object), scope).owner !== owner) return false;
    const key = staticMemberKeyName(target);
    const methods = key === null ? [] : containerSlotValues(owner, key, true);
    if (methods.length !== 1 || !FUNCTION_LIKE_NODE_TYPES.has(methods[0].type) || thisReaders.has(methods[0])) return false;
    activeBorrows.add(ref);
    try {
      if (pairing.viaForwarder && (!localForwarder(call)
        || maySkipInvokedBody(call, callPairing(call, programNode, invokerOptions)))) return false;
      // Let the invocation canon check the slots actually read, including an inner bind.
      // Calling Reflect.apply directly does not read any of them from the function.
      const checked = callPairing(call, programNode, {
        ...invokerOptions,
        isApplyForwarder: applyForwarders && censusApplyForwarder,
        ownInvoker(member, receiver, synthetic) {
          const fn = peelToBareExpr(member.object);
          const slot = memberKeyName(member);
          return heldOwner(fn, scope).owner === target && (links.some(([name, binding]) => openedBy(slot, name, binding))
            || censusSlotWritten(programNode, aliasInit, member)
            || censusSlotWritten(programNode, aliasInit, receiverSlotRead(target, slot)))
            || invokerOptions.ownInvoker(member, receiver, synthetic);
        },
      });
      return checked.callee === pairing.callee && unwrapRuntimeExpr(checked.thisArg) === ref;
    } finally {
      activeBorrows.delete(ref);
    }
  }
  function borrowsOpenedForOwner(openings, key) {
    if (openings.borrowOpened?.has(key)) return openings.borrowOpened.get(key);
    const nodes = openings.borrows?.get(key);
    if (!nodes) return false;
    let opened = false;
    for (const node of nodes) {
      if (!unusedBorrowReceiver(node)) {
        opened = true;
        break;
      }
    }
    // Skip caching a bucket verdict while a recursive borrow check is active.
    if (!activeBorrows.size) (openings.borrowOpened ??= new Map()).set(key, opened);
    return opened;
  }
  function openedThrough(kind, name, owner, seen) {
    // An importer can replace an invoker through any exported alias of the function.
    if (kind !== 'read' && kind !== 'write' && (owner === null || owner === programNode)
      && (exportedCallableNames.has(name) || programTopLevelIsRealm(programNode))) return true;
    let openings = openingsByName.get(name);
    if (!openings) {
      openings = { read: new Set(), write: new Set(), aliases: [] };
      function resolved(scopes) {
        // null is the binding of a top-level var. Only undefined opens every namesake.
        return scopes ? declarations.resolve(name, scopes) : undefined;
      }
      const reads = bareReadRefs.get(name);
      if (reads) for (const node of reads) {
        const binding = resolved(referenceScopes.get(node));
        const alias = ownerAliasReads.get(node);
        if (alias) openings.aliases.push({ owner: binding, alias });
        else if (binding !== undefined && receiverBorrows.has(node)) pushMultimap(openings.borrows ??= new Map(), binding, node);
        else if (!(applyForwarders && invokingCalls.has(node))) openings.read.add(binding);
      }
      const unreadable = unreadableRefsForName(name);
      if (unreadable) for (const node of unreadable) openings.read.add(resolved(referenceScopes.get(node)));
      const writes = callablePropertyWrites.get(name);
      if (writes) for (const { scopes } of writes) openings.write.add(resolved(scopes));
      openingsByName.set(name, openings);
    }
    const owners = openings[kind === 'invoker' ? 'read' : kind];
    if (!owners) {
      // Check just the borrowed function's invoked slot, including writes through its aliases below.
      if (scopedPropertyWrites(name, owner)?.some(({ target }) => {
        const receiver = unwrapRuntimeExpr(target.object);
        const key = memberReadKeyName(target);
        return receiver?.type === 'Identifier' && (key === null || key === kind);
      })) return true;
    } else if (owners.has(owner) || owners.has(undefined)) return true;
    // The method can itself require an openness check. Ask only about this binding's receivers.
    if ((kind === 'read' || kind === 'invoker') && borrowsOpenedForOwner(openings, owner)) return true;
    for (const entry of openings.aliases) {
      if (entry.owner !== owner && entry.owner !== undefined || seen.has(entry.alias)) continue;
      seen.add(entry.alias);
      if (openedThrough(kind, entry.alias.name, entry.alias.owner, seen)) return true;
    }
    return false;
  }
  // does a read of the class this binding holds hand its statics to callers the census cannot count? a member
  // read names its key and an alias's reads answer for it, while a construction hands them only to an instance
  // a `constructor` read reaches (`readsConstructorKey`), and a subclass calls them as its own unless its static
  // context reaches past its name or it is handed on in turn (a namesake's reads count, to stay on the safe
  // side); every other read - an argument, a return, a key no canon names - hands them out
  // A dynamic key can recover the constructor of the instance actually indexed.
  // Resolve the key and the receiver in their recorded scopes, once per file.
  let computedConstructors;
  function computedConstructorRead(callee) {
    if (!computedConstructors) {
      computedConstructors = new Set();
      for (const member of memberUses) {
        if (!member.computed || staticMemberKeyName(member) !== null) continue;
        const instances = aliasedValues(aliasInit, member.object, new Set());
        if (instances.every(instance => !(instance.type === 'NewExpression'))) continue;
        const keys = censusKeyNames(member.property, 0, false);
        if (keys && !keys.includes('constructor')) continue;
        for (const instance of instances) if (instance.type === 'NewExpression') {
          computedConstructors.add(unwrapRuntimeExpr(instance.callee));
        }
      }
    }
    if (computedConstructors.has(callee)) return true;
    const holder = constructedRefs.get(callee);
    if (!holder) return false;
    const scopes = referenceScopes.get(callee);
    const owner = localCallableOf(callee.name, scopes, localCallables, sharedCallableScope());
    let exposesMember = false;
    if (CLASS_NODE_TYPES.has(owner?.type)) {
      if (exposedThis.has(classConstructorFunction(owner))) return true;
      if (!exposingInstanceMembers.has(owner)) exposingInstanceMembers.set(owner, !!owner.superClass || owner.body.body.some(
        member => !member.static && member.kind !== 'constructor' && exposedThis.has(member.value ?? member),
      ));
      exposesMember = exposingInstanceMembers.get(owner);
    }
    if (holder.type === 'VariableDeclarator' && holder.id.type === 'Identifier') {
      return exposesMember && readsThrough.has(holder.id.name)
        || openedBy('read', holder.id.name, declarations.resolve(holder.id.name, scopes ?? []));
    }
    if (isMemberAccessNode(holder)) return exposesMember;
    return holder.type !== 'ExpressionStatement' && !(holder.type === 'UnaryExpression' && holder.operator === 'void');
  }
  let classReads;
  function classStaticsHandedOut(name, owner, seen = new Set()) {
    classReads ??= new Map();
    let reads = classReads.get(name);
    if (!reads) {
      const refs = [...bareReadRefs.get(name) ?? [], ...unreadableRefsForName(name) ?? []];
      reads = refs.map(node => ({ node, owner: declarations.resolve(name, referenceScopes.get(node) ?? []) ?? null }));
      classReads.set(name, reads);
    }
    return reads.some(({ node, owner: read }) => {
      if (read !== owner && read !== null && owner !== null || seen.has(node)) return false;
      seen.add(node);
      const alias = ownerAliasReads.get(node);
      if (alias) return classStaticsHandedOut(alias.name, alias.owner, seen);
      if (constructedRefs.has(node)) return constructionExposesStatics(programNode, node);
      const subclass = heritageRefs.get(node);
      return !subclass || subclass.type !== 'ClassDeclaration' || !subclass.id || classReachesItselfUnnamed(subclass)
        || classStaticsHandedOut(subclass.id.name, null, seen);
    });
  }
  function comparesIdentity(ref) {
    const path = peelTransparentExprAncestorPath(sharedCallableScope().sourcePath(ref));
    return EQUALITY_OPERATORS.has(path?.parentPath?.node.operator) && valueIsDroppedAt(path);
  }
  // Returning an instance opens future calls through its constructor. At the first
  // lookup the class can still be private: its own method body only runs after that lookup.
  // A saved writer remains possible until a definite replacement rules it out at capture.
  function initialMemberMayBeRead(member, callee = null) {
    const receiver = unwrapRuntimeExpr(member.object);
    if (receiver?.type !== 'Identifier' || exportedCallableNames.has(receiver.name)) return callee ? false : null;
    const scopes = referenceScopes.get(receiver);
    const binding = scopes && declarations.resolve(receiver.name, scopes);
    if (!binding || binding === programNode && programTopLevelIsRealm(binding)) return callee ? false : null;
    referencesByName ??= Map.groupBy(nameUses, ref => ref.name);
    let refs = referencesByName.get(receiver.name);
    if (!refs) return callee ? false : null;
    let capturedAliases;
    let path;
    let literal;
    if (callee) {
      const cls = localCallableOf(receiver.name, scopes, localCallables, sharedCallableScope(), binding);
      if (cls?.type !== 'ClassDeclaration' || cls.id?.name !== receiver.name || !nodeRangeContains(cls, callee)
        || classCarriesDecorators(cls)) return false;
    } else {
      // Capture and invocation both select the slot at this read.
      path = peelTransparentExprAncestorPath(sharedCallableScope().sourcePath(member));
      const capture = path?.parentPath?.node;
      if (!(capture?.type === 'VariableDeclarator' && capture.init === path.node
        || isCallShape(capture) && capture.callee === path.node) || bareReadRefs.has('eval')) return null;
      literal = heldOwner(receiver, sharedCallableScope()).owner;
      if (literal && chainedLiteralOpened(literal, 'both', [[receiver.name, binding]])) return null;
      // A local const alias is another spelling of the same literal. Include its uses at capture.
      if (literal && !writesPastCeiling(refs)) for (let i = 0; i < refs.length; i++) {
        const ref = refs[i];
        const alias = ownerAliasReads.get(ref);
        if (!alias || exportedCallableNames.has(alias.name) || heldOwner(ref, sharedCallableScope()).owner !== literal) continue;
        const decl = sharedCallableScope().sourcePath(ref)?.parentPath;
        if (decl?.parentPath?.node.kind !== 'const') continue;
        const uses = referencesByName.get(alias.name) ?? [];
        if (writesPastCeiling(uses) || capturedAliases?.has(ref)) continue;
        if (!capturedAliases) {
          capturedAliases = new Set();
          refs = [...refs];
        }
        capturedAliases.add(ref);
        refs.push(...uses.filter(use => declarations.resolve(use.name, referenceScopes.get(use) ?? []) === alias.owner));
        if (writesPastCeiling(refs)) return null;
      }
    }
    // A budget decline leaves a saved writer possible and a class receiver open.
    if (writesPastCeiling(refs)) return callee ? false : null;
    let inertStores;
    const unexposed = noReassignmentReachesUsage({
      reassignmentNodes: refs.filter(ref => {
        if (ref === receiver || nodeRangeContains(member.object, ref) || capturedAliases?.has(ref)
          || !callee && ref.name === receiver.name
            && declarations.resolve(ref.name, referenceScopes.get(ref) ?? []) !== binding) return false;
        // A plain store in another own data slot cannot replace the captured method.
        if (literal?.type === 'ObjectExpression') {
          if (ref.name !== receiver.name && heldOwner(ref, sharedCallableScope()).owner !== literal) return true;
          const borrow = receiverBorrows.get(ref);
          const invoked = borrow && peelCalleeValue(pairings.get(borrow)?.callee);
          // Calling the very binding being initialized cannot hand its this out before capture.
          if (invoked?.type === 'Identifier' && peelCalleeValue(peelCalleeValue(borrow.callee)?.object) === invoked
            && heldOwner(invoked, sharedCallableScope()).owner === member) return false;
          const access = peelTransparentExprAncestorPath(sharedCallableScope().sourcePath(ref))?.parentPath;
          const write = access?.parentPath?.node;
          if (isMemberAccessNode(access?.node) && write?.operator === '=' && write.left === access.node) {
            const key = staticMemberKeyName(access.node);
            const slot = key !== null && key !== '__proto__' && objectLiteralSlotMember(literal, key, null, literalSlotMembers);
            if (slot && slot.kind !== 'get' && slot.kind !== 'set') {
              if (key !== staticMemberKeyName(member)) return false;
              if (inertFunction(write.right)) {
                (inertStores ??= []).push(write);
                return false;
              }
            }
          }
        }
        // Comparing the binding's identity does not hand it out. Coercive comparisons can call user code.
        return !comparesIdentity(ref);
      }),
      usagePath: path ?? sharedCallableScope().sourcePath(member),
      bindingScopeNode: binding,
      deferredWriteFollows: callee && (ref => nodeRangeContains(callee.body, ref)),
    });
    if (callee) return unexposed;
    return !unexposed || !inertStores || !reassignmentDominatesUsage({ reassignmentNodes: inertStores, usagePath: path });
  }
  let savedMethodReads;
  function possibleSavedWriter(member, call, pairing) {
    const invocation = peelCalleeValue(call.callee);
    if (isMemberAccessNode(invocation) && peelCalleeValue(invocation.object) === pairing.callee) {
      // A store on the captured function can replace its own invoker through either spelling.
      const keys = [staticMemberKeyName(member), staticMemberKeyName(invocation)];
      if (censusSlotWritten(programNode, aliasInit, invocation)
        || heldOwner(pairing.callee, sharedCallableScope()).links.some(([name, owner]) => openedBy('write', name, owner))
        || writtenSlotValues(written, peelCalleeValue(member.object).name, JSON.stringify(keys)).length) return false;
    }
    savedMethodReads ??= new WeakMap();
    if (!savedMethodReads.has(member)) savedMethodReads.set(member, initialMemberMayBeRead(member));
    return savedMethodReads.get(member) !== false && !literalGuardSkips(sharedCallableScope().sourcePath(call));
  }
  let writerThisMembers;
  let writerOwnerChanges;
  let writerOwnerReferences;
  function writerReceiverMembers(fn, scope) {
    writerThisMembers ??= new WeakMap();
    if (!writerThisMembers.has(fn)) {
      const members = [];
      const pending = [fn];
      while (pending.length) {
        const node = pending.pop();
        if (node.type === 'ThisExpression' && !comparesIdentity(node)) {
          members.push(peelTransparentExprAncestorPath(scope.sourcePath(node))?.parentPath);
        }
        walkAstChildren(node, item => pending.push(item));
      }
      writerThisMembers.set(fn, members);
    }
    return writerThisMembers.get(fn);
  }
  // A private literal supplies the actual this. A false data guard cannot run any use of the parameter.
  function receiverSkipsArgument(fn, param, pairing, member, scope) {
    const direct = invokingCalls.get(member);
    const receiver = peelCalleeValue(pairing.thisArg ?? (direct && pairings.get(direct) === pairing ? member.object : null));
    if (receiver?.type !== 'Identifier' || param?.type !== 'Identifier' || fn.type === 'ArrowFunctionExpression'
      || exposedThis.has(fn) || referencesArguments(fn) || bareReadRefs.has('eval')
      || exportedCallableNames.has(receiver.name)) return false;
    const held = heldOwner(receiver, scope);
    if (held.owner?.type !== 'ObjectExpression' || held.links.length !== 1 || literalHasUnnameableSlot(held.owner)
      || chainedLiteralOpened(held.owner, 'both', held.links)) return false;
    const [[, binding]] = held.links;
    if (!binding || binding === programNode && programTopLevelIsRealm(binding)) return false;
    referencesByName ??= Map.groupBy(nameUses, ref => ref.name);
    const uses = referencesByName.get(param.name);
    const owners = referencesByName.get(receiver.name);
    if (!uses || !owners || writesPastCeiling(uses)) return false;

    function slotValue(access, object = null) {
      if (!isMemberAccessNode(access) || (object ? access.object !== object : access.object.type !== 'ThisExpression')) return undefined;
      const key = staticMemberKeyName(access);
      const slot = key !== null && objectLiteralSlotMember(held.owner, key, null, literalSlotMembers);
      const init = unwrapRuntimeExpr(slot?.value);
      const value = init?.type === 'UnaryExpression' && init.operator === '-' && typeof init.argument.value === 'number'
        ? literalNodeValue(init) : guardLiteralValue(init);
      return value === null || typeof value !== 'object' ? value : undefined;
    }
    function data(test) {
      if (test?.type !== 'UnaryExpression' || test.operator !== '!') return slotValue(test);
      const value = slotValue(unwrapRuntimeExpr(test.argument));
      return value === undefined ? undefined : !value;
    }
    function inactiveExit(statement) {
      if (statement.type !== 'IfStatement') return true;
      const value = data(unwrapRuntimeExpr(statement.test));
      const taken = value === undefined ? null : value ? statement.consequent : statement.alternate;
      return !taken || !nodeAlwaysHardExits(taken);
    }
    function assignsData(access, object = null) {
      const write = access?.parentPath?.node;
      return write?.operator === '=' && write.left === access.node && slotValue(access.node, object) !== undefined;
    }
    function preservesData(access, object = null) {
      const value = slotValue(access?.node, object);
      if (value === undefined) return false;
      const write = access.parentPath?.node;
      if (write?.operator === '=' && write.left === access.node) return Object.is(value, guardLiteralValue(unwrapRuntimeExpr(write.right)));
      const accessOuter = climbTransparentWrapperPath(access);
      return !writeTargetRefs.has(access.node)
        && !isMemberMutationContext(accessOuter.node, accessOuter.parentPath?.node, accessOuter.parentPath?.parentPath?.node);
    }
    let guarded = false;
    for (const ref of uses) if (ref !== param && declarations.resolve(param.name, referenceScopes.get(ref) ?? []) === fn) {
      const source = scope.sourcePath(ref);
      if (findEnclosingFunctionLikePath(source)?.node !== fn
        || !literalGuardSkips(source, data, fn) && precedingSiblingsExitFree(source, fn, inactiveExit)) return false;
      guarded = true;
    }
    if (!guarded) return false;
    // Only a possible writer with an inactive guard pays for checking its other uses of this, once per body.
    const thisReads = writerReceiverMembers(fn, scope);
    let thisWrites;
    for (const access of thisReads) if (!preservesData(access)) {
      if (!assignsData(access)) return false;
      (thisWrites ??= []).push(access.node.object);
    }
    // Classify owner references once per key. Read-only calls cannot alter the data;
    // stores, other calls and escapes stay in the list checked at each call site.
    const methodKey = staticMemberKeyName(member);
    writerOwnerChanges ??= new WeakMap();
    let byKey = writerOwnerChanges.get(held.owner);
    if (!byKey) writerOwnerChanges.set(held.owner, byKey = new Map());
    let changes = byKey.get(methodKey);
    if (!changes) {
      writerOwnerReferences ??= new WeakMap();
      let byBinding = writerOwnerReferences.get(owners);
      if (!byBinding) writerOwnerReferences.set(owners, byBinding = Map.groupBy(
        owners,
        ref => declarations.resolve(receiver.name, referenceScopes.get(ref) ?? []),
      ));
      changes = (byBinding.get(binding) ?? []).filter(ref => {
        if (comparesIdentity(ref)) return false;
        const use = peelTransparentExprAncestorPath(scope.sourcePath(ref));
        const call = receiverBorrows.get(ref) ?? (isCallShape(use?.parentPath?.node)
          ? use.parentPath.node : invokingCalls.get(use?.parentPath?.node));
        const paired = call && pairings.get(call);
        const invoked = paired && peelCalleeValue(paired.callee);
        const target = invoked?.type === 'Identifier' ? heldOwner(invoked, scope).owner : invoked;
        const receives = paired?.thisArg ? peelCalleeValue(paired.thisArg) === ref
          : isMemberAccessNode(invoked) && peelCalleeValue(invoked.object) === ref;
        if (receives && methodKey !== null && isMemberAccessNode(target) && staticMemberKeyName(target) === methodKey
          && heldOwner(peelCalleeValue(target.object), scope).owner === held.owner
          && !maySkipInvokedBody(call, paired)) return false;
        if (isMemberAccessNode(use?.parentPath?.node) && use.parentPath.node.object === use.node
          && staticMemberKeyName(use.parentPath.node) === methodKey
          && use.parentPath.parentPath?.node.type === 'VariableDeclarator' && use.parentPath.parentPath.node.init === use.parentPath.node) {
          const slot = objectLiteralSlotMember(held.owner, methodKey, null, literalSlotMembers);
          if (slot) return false;
        }
        return !preservesData(use?.parentPath, use.node);
      });
      byKey.set(methodKey, changes);
    }
    if (writesPastCeiling(changes)) return false;
    if (changes.length) changes = changes.filter(ref => ref !== receiver && ref !== member.object);
    if (thisWrites) changes = changes.concat(thisWrites);
    if (changes.length) {
      const call = receiverBorrows.get(receiver) ?? direct;
      if (!call || pairings.get(call) !== pairing || changes.some(ref => nodeRangeContains(call, ref))) return false;
      // A later data store in the only invocation cannot change an earlier guard.
      // Another name for the method, another call, or a repeated activation leaves it possible.
      let privateCall;
      function afterGuard(ref) {
        if (!nodeRangeContains(fn.body, ref) || !assignsData(scope.sourcePath(ref)?.parentPath, ref)) return false;
        if (privateCall === undefined) {
          const invoked = peelCalleeValue(pairing.callee);
          const slot = objectLiteralSlotMember(held.owner, methodKey, null, literalSlotMembers);
          const saved = invoked?.type === 'Identifier' && referencesByName.get(invoked.name);
          privateCall = !fn.id && (slot === fn || slot?.value === fn) && !writesPastCeiling(owners)
            && (invoked === member || saved && !writesPastCeiling(saved) && !exportedCallableNames.has(invoked.name)
              && heldOwner(invoked, scope).links.length === 1)
            && noReassignmentReachesUsage({ usagePath: scope.sourcePath(call), bindingScopeNode: binding, reassignmentNodes: [
              ...(saved || []).filter(other => other !== invoked),
              ...owners.filter(other => other !== receiver && other !== member.object
                && !assignsData(scope.sourcePath(other)?.parentPath, other) && !preservesData(scope.sourcePath(other)?.parentPath, other)),
            ] });
        }
        return privateCall && thisReads.every(access => assignsData(access)
          || noReassignmentReachesUsage({ reassignmentNodes: [ref], usagePath: access, bindingScopeNode: fn }));
      }
      if (!noReassignmentReachesUsage({
        reassignmentNodes: changes,
        usagePath: scope.sourcePath(call),
        bindingScopeNode: binding,
        deferredWriteFollows: afterGuard,
      })) return false;
    }
    return true;
  }
  // ... by either
  function openedBinding(name, owner) {
    return openedBy('read', name, owner) || openedBy('write', name, owner);
  }
  // ... and by nothing but member WRITES: no bare read hands it out and no unreadable key reaches
  // through it, so those writes are all that sets what one of its keys holds
  function openedOnlyByWrites(name, owner) {
    return !openedBy('read', name, owner);
  }
  function skipsParameterArgument(node, bound, pairing, argument) {
    const name = peelCalleeValue(pairing.callee);
    if (!staticArgumentOwner(argument)) return false;
    const captured = name?.type === 'Identifier' && pairing.thisArg ? heldOwner(name, callableScopeFacts).owner : name;
    return isMemberAccessNode(captured) && receiverSkipsArgument(node, bound, pairing, captured, callableScopeFacts);
  }
  // the parameter half of accountability, answered ONCE and late: a caller supplies a parameter, so
  // the question is which callers exist, and only the finished walk holds every reference and every
  // call. a construct this file binds under a name nothing but a CALL ever reads reaches no caller
  // the walk cannot see, so its parameters hold what those calls put there - recorded as the alias
  // hops they are, which every stamp already follows. anything else keeps the shape's own verdict.
  // both readers ask, since either reducer may stamp first and the answer must not move with that -
  // nor with the facts, which is why the one shared bag is read here and handed to nobody
  let parametersDecided = false;
  // eslint-disable-next-line max-statements -- one completed census owns scoped caller closure and parameter pairing
  function decideParameterAccountability() {
    if (parametersDecided) return;
    parametersDecided = true;
    const callableScope = sharedCallableScope();
    let prototypeWrites;
    function notePrototype(target, site) {
      const fn = calleeFunctionOf(target, localCallables, callableScope);
      if (fn) pushMultimap(prototypeWrites ??= new Map(), fn, site);
    }
    if (prototypeAssignments) for (const site of prototypeAssignments) notePrototype(unwrapRuntimeExpr(site.left).object, site);
    if (hasPrototypeSetter) for (const call of callNodes) {
      const head = peelToBareExpr(call.callee);
      if (!call.arguments?.length || call.arguments.length === 1 && call.arguments[0].type !== 'SpreadElement' || isMemberAccessNode(head)
        && !['call', 'apply', 'setPrototypeOf'].includes(memberKeyName(head))) continue;
      const pairing = callPairing(call, programNode, invokerOptions);
      const proto = builtinCallee(pairing.callee);
      if (proto?.method !== 'setPrototypeOf' || proto.namespace !== 'Object' && proto.namespace !== 'Reflect') continue;
      const first = resolveCallArgument(pairing.args, 0, invokerIsMutated);
      if (first) notePrototype(first, call);
      else {
        const lists = storedArgumentLists(call, mutatorArgumentList(pairing))?.lists;
        if (lists) for (const list of lists) notePrototype(list[0], call);
      }
    }
    // Normalize direct, invoker and tagged calls before deciding which other references
    // merely forward a local callable and which open its caller set.
    const invoked = new Set();
    let immediateCalls;
    const callsTo = new Map();
    for (const node of callNodes) {
      const member = prototypeWrites && peelToBareExpr(node.callee);
      if (isMemberAccessNode(member) && ['call', 'apply'].includes(memberKeyName(member))) {
        const method = calleeFunctionOf(member.object, localCallables, callableScope);
        const sites = prototypeWrites.get(method);
        const path = sites && callableScope.sourcePath(node);
        if (path && !noReassignmentReachesUsage({ reassignmentNodes: sites, usagePath: path, bindingScopeNode: programNode })) {
          // A getter can return the ordinary invoker. Select from the result of the actual call.
          const apply = memberKeyName(member) === 'apply' ? callPairing(node) : null;
          memberCallees.set(nodePositionKey(member) ?? member, [{ method, offset: 1, apply }]);
          callableScope.calleeValues.set(member, null);
        }
      }
      const { callee } = invocationOf(node);
      invoked.add(peelCalleeValue(callee));
      // The normalized callee identifies inline calls in both parser representations.
      if (FUNCTION_LIKE_NODE_TYPES.has(callee?.type)) (immediateCalls ??= new Map()).set(callee, node);
    }
    for (const node of nameUses) {
      if (!nonCalleeNameUses.has(node.name) && !invoked.has(node)) nonCalleeNameUses.add(node.name);
    }
    const forwarded = new Set();
    const open = new Set();
    const callableNames = new Set(),
          methodOwners = new Set();
    // ... a name holding a literal or a class, or a name holding such a name (`const A = K`): asked by name
    // once, so a read of an ordinary alias never asks the callee canon
    const ownerNames = new Map();
    function holdsOwner(name) {
      if (ownerNames.has(name)) return ownerNames.get(name);
      ownerNames.set(name, false);
      const holds = !!aliasInit.get(name)?.some(entry => {
        const value = unwrapRuntimeExpr(entry.value);
        return value?.type === 'ObjectExpression' || CLASS_NODE_TYPES.has(value?.type)
          || value?.type === 'Identifier' && holdsOwner(value.name);
      });
      ownerNames.set(name, holds);
      return holds;
    }
    for (const [name, entries] of localCallables) {
      if (holdsOwner(name)) methodOwners.add(name);
      const owners = localCallableOwners(name, entries, declarations);
      for (const [index, { value }] of entries.entries()) {
        const owner = owners.of[index];
        const host = calleeFunctionOf(value, localCallables, callableScope);
        if (!host) continue;
        callableNames.add(name);
        if (!callsTo.has(host)) callsTo.set(host, []);
        if (owners.bindings.get(owner).entries.length !== 1 || bindingCounts.get(name)?.get(owner) !== 1 || exportedCallableNames.has(name)
          || handedToDecorators(value)) open.add(host);
        else if (value?.type === 'Identifier' || isMemberAccessNode(value)) forwarded.add(value);
      }
    }
    // A method and its local aliases have one caller set. Any unaccounted read of any
    // spelling opens that set; resolving a fixed callee alone is not a closure proof.
    for (const uses of [nameUses, memberUses]) for (const node of uses) {
      // The completed declaration pass identifies possible callable spellings first.
      // Ordinary values and members of other receivers cannot open a local caller set.
      if (node.type === 'Identifier' ? !callableNames.has(node.name)
        : !methodOwners.has(unwrapRuntimeExpr(node.object)?.name)) continue;
      if (invoked.has(node) || forwarded.has(node)) continue;
      const host = calleeFunctionOf(node, localCallables, callableScope);
      if (host) open.add(host);
    }
    for (const node of callNodes) {
      const host = calleeFunctionOf(peelCalleeValue(invocationOf(node).callee), localCallables, callableScope);
      if (!host || open.has(host)) continue;
      let calls = callsTo.get(host);
      if (!calls) callsTo.set(host, calls = []);
      calls.push(invocationOf(node));
    }
    // ... and so does a class's static whose class this file hands on (`classStaticsHandedOut`)
    for (const [host, chain] of callableScope.classStaticChains) {
      if (chain.some(([name, owner]) => openedBy('statics', name, owner))) open.add(host);
    }
    for (const host of open) callsTo.delete(host);
    if (hasDisabledConstructor) borrowedCallers = callsTo;
    const roots = RECORDED_MUTATION_ROOTS.get(programNode);
    if (roots && 'spreadCallers' in roots) roots.spreadCallers = callsTo;
    const waiting = new Map();
    // A writer whose actual argument names a closed caller's parameter can precede
    // that caller in declaration order. Wake it once the caller's pairs have been recorded.
    function revisit(host) {
      // A Map iterator also visits keys reinserted after its current position.
      parameterHosts.delete(host.node);
      parameterHosts.set(host.node, host);
    }
    function forwardedTo(argument, writer) {
      const id = unwrapRuntimeExpr(argument);
      if (id?.type !== 'Identifier') return false;
      const owner = declarations.resolve(id.name, referenceScopes.get(id) ?? []);
      if (!callsTo.has(owner)) return false;
      if (!namesOfParameters(owner)?.has(id.name)) return false;
      if (closedParameterHosts.has(owner)) return true;
      let writers = waiting.get(owner);
      if (!writers) {
        waiting.set(owner, writers = new Set());
        // A caller visited before its writer can now have an upstream dependency of its own.
        const caller = parameterHosts.get(owner);
        if (caller) revisit(caller);
      }
      writers.add(writer);
      return false;
    }
    for (const host of parameterHosts.values()) {
      const { node, frame } = host;
      const calls = callsTo.get(node) ?? [];
      const relevant = host.forwarded || (node.params ?? []).some(param => carriesKnownCtor(param))
        || calls.some(({ args }) => args.some(argument => carriesKnownCtor(argument)
          || isMemberAccessNode(argument) && roots?.scopesWithStores.has(node)));
      if (!relevant) {
        host.forwarded = (waiting.has(node) || RECORDED_MUTATION_ROOTS.get(programNode)?.scopesWithStores.has(node))
          && calls.some(({ args }) => args.some(argument => forwardedTo(argument, host)));
        if (!host.forwarded) continue;
      }
      const pairs = !callsTo.has(node) || referencesArguments(node) ? null
        : parameterValuePairs(node, calls, aliasInit, false, thisReaders.has(node) ? skipsParameterArgument : null);
      if (pairs) {
        closedParameterHosts.add(node);
        const writers = waiting.get(node);
        if (writers) for (const writer of writers) if (!writer.forwarded) {
          writer.forwarded = true;
          revisit(writer);
        }
      }
      if (!pairs) {
        unaccountableDeclarations.record(node, frame, isUnaccountableBinding);
        // ... but a parameter's own DEFAULT is a value this file spells, so the slots its pattern
        // takes pair with it whoever the caller is. without the pairing a RENAMED slot lost the
        // name it came from (`{ Set, Map: M } = globalThis` widened `Set` and left `M` narrow,
        // one escape answered two ways by spelling alone). at EVERY depth: a default one level down
        // (`([{ Set } = globalThis])`) is a value the file spells just as much as the parameter's own
        const paramsScope = declarationScopesOf(node, frame).own;
        const { params } = node;
        if (params) for (const param of params) {
          for (const { left, right } of patternDefaultPairs(param)) recordPatternAlias(left, right, paramsScope);
        }
        // ... and a host the source INVOKES where it stands takes its arguments from that very call
        // and from nowhere else: the file spells them, so the slots pair with them however the
        // accountability question above was answered
        const invocation = immediateCalls?.get(node);
        const paramPairs = invocation
          ? parameterValuePairs(node, [invocationOf(invocation)], aliasInit, referencesArguments(node)) : null;
        if (paramPairs) for (const [bound, value] of paramPairs) {
          recordPatternAlias(bound, value, paramsScope);
        }
        continue;
      }
      const paramScope = declarationScopesOf(node, frame).own;
      for (const [bound, value] of pairs) recordPatternAlias(bound, value, paramScope);
    }
  }
  // WHOSE value a reference stands for, in the three answers the two flavors read differently.
  // `proven`: no declaration of this file reaches it, so it IS the realm's - both flavors owe the
  // family. `maybe`: a declaration reaches it but this census cannot enumerate what that binding
  // holds (a parameter, a catch, an import local, a for-x head), so it MIGHT be the realm's - the
  // global flavor owes it (it patches the one slot every read lands on, a caller's value included)
  // while the pure flavor does not: pure substitutes its minted binding only where the realm is
  // proven, and a value a caller supplies is not a binding this pass ever wrote. `null`: the file's
  // own binding, which neither owes. an unrecorded reference is one this reducer never saw, and it
  // rules nothing out - the widening answer. a realm slot an assignment writes holds what the file wrote
  // there, never the realm's own value
  function classifyRealmReference(node) {
    decideParameterAccountability();
    if (realmSlotTargets.has(node)) return null;
    const scopes = referenceScopes.get(node);
    if (scopes === undefined) return 'proven';
    const owners = outerEvaluatedOwners.get(node);
    const reaching = owners ? scopes.filter(scope => !owners.has(scope)) : scopes;
    const owner = declarations.resolve(node.name, reaching);
    if (owner === undefined) return 'proven';
    return unaccountableDeclarations.resolve(node.name, reaching) === owner ? 'maybe' : null;
  }
  // the head of a for-x statement declares in the STATEMENT's own lexical frame, and its declarator
  // carries no init for the graph to record - the census reaches it from the statement, where the
  // frame the declarator would have been visited with is still spellable
  function recordForXHead(node, frame) {
    if (node.left?.type !== 'VariableDeclaration') return;
    const headFrame = { parentNode: node.left, scopes: [...frame?.scopes ?? [], node] };
    const headDeclarations = node.left.declarations;
    if (headDeclarations) for (const declarator of headDeclarations) {
      unaccountableDeclarations.record(declarator, headFrame);
    }
  }
  // File a stored value under its named receiver. Unknown keys use the receiver's wildcard;
  // an unnamed receiver hands the value out immediately. The name written through keys the write and
  // alias classes tie the bindings, so namesakes in unrelated functions share their writes - which only
  // widens an entry choice in pure and a load in usage-global.
  function fileSlotWrite(target, value, frame, installedKey = undefined) {
    if (ignoredWriteValues.has(value)) return;
    for (const chain of writeTargetChains(target)) {
      let dynamicReceiver;
      if (installedKey === null || installedKey === undefined && chain.keys.at(-1) === null) {
        const member = installedKey === undefined ? unwrapRuntimeExpr(target) : null;
        dynamicReceiver = member?.object ?? target;
        if (optedOutNodes && preserveRealmReads) (symbolWriteTargets ??= new Map()).set(dynamicReceiver, member?.property);
      }
      fileChainWrite(chain, { value, scopes: frame?.scopes ?? [], thisOwner: frame?.thisOwner, installedKey, dynamicReceiver });
    }
  }
  function fileChainWrite({ root, keys: chainKeys }, { value, scopes, thisOwner, installedKey, dynamicReceiver }) {
    const keys = installedKey === undefined ? chainKeys : [...chainKeys, installedKey];
    if (root?.type !== 'Identifier') {
      const key = installedKey !== undefined ? installedKey ?? '*' : unrootedWriteKey({ root, keys }, thisOwner);
      if (key !== null) unrootedKeys.add(key);
      return escaped.add(value);
    }
    if (keys.length === 1) setterStoreHosts.add(scopes.findLast(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type)));
    // a key this census cannot NAME still names a slot of THIS file's container: what the write
    // loses is which slot, not whose. filed under the wildcard the read side already asks with, it
    // takes the same released-or-kept verdict every named write takes - handing it out instead made
    // `c[dyn] = C` cost the whole namespace, exactly what `c.d = C` beside it does not
    const firstUnknown = keys.indexOf(null);
    const pathKeys = firstUnknown === -1 ? keys : [...keys.slice(0, firstUnknown), '*'];
    const path = JSON.stringify(pathKeys);
    // the receiver of a ONE-key write is replaced, not read - a deeper chain (`c.a.b = X`) does read
    // the level above the slot it replaces, and stays a read of the container
    if (keys.length === 1 && installedKey === undefined) writeTargetRefs.add(root);
    slotWrites.push({ root, keys: pathKeys, value, scopes, dynamicReceiver, installed: installedKey !== undefined });
    let paths = written.get(root.name);
    if (!paths) written.set(root.name, paths = new Map());
    let values = paths.get(path);
    if (!values) paths.set(path, values = []);
    return values.push(value);
  }
  // `at` is the scope the name BINDS in, kept beside the value so a reference resolves the name the
  // way the language does: an inner shadow's value belongs to the inner scope alone, and answering
  // by spelling handed the outer binding's value to a leaf that never reaches it. A write carries
  // its target instead: the completed declaration index resolves its owner on the first query.
  function recordAliasInit(name, value, at, target = null, keyAlias = false) {
    let values = aliasInit.get(name);
    if (!values) aliasInit.set(name, values = []);
    values.push({ at, value, target, aliases: target ? aliasInit : null, paired: walked, keyAlias });
  }
  // A retained pattern reads a static off the value a literal slot supplies, including a getter's
  // return. Pure substitutes its own constructor into that value, so the named static must be ON it:
  // the narrow `*/constructor` module installs none of the constructor's own statics. Only an OWN
  // static counts (intrinsic properties already exist on the narrow entry), and only where that
  // slot can supply the constructor. The VALUES a
  // destructure can land on are what the source can hand the pattern - a container name or a container
  // literal: a selection reaches every arm, and each arm is read by the same pattern - the arm a run
  // takes is not this census's to decide. an effect spelled ahead of the value belongs to the SOURCE and
  // not to the value, so the union's flattener peels it first - `const box = (n++, { Map })` holds the
  // literal exactly as the bare spelling does. The completed value census follows aliases and
  // selection arms in their own scopes; all native wrappers share that answer.
  function stampCtorStaticReadThroughSlot(pattern, source, retainedReads) {
    let seen = retainedReads.get(pattern);
    if (seen?.has(source)) return;
    if (!seen) retainedReads.set(pattern, seen = new Set());
    seen.add(source);
    let values;
    // an ARRAY pattern names its slots by INDEX, an object pattern by key - one walk over the pairs
    const slots = pattern?.type === 'ArrayPattern'
      ? pattern.elements.map((element, at) => [String(at), patternSlotTarget(element)])
      : pattern?.type === 'ObjectPattern'
        ? pattern.properties
          .filter(prop => prop.type === 'Property' || prop.type === 'ObjectProperty')
          .map(prop => [prop.computed ? censusResolveKey({ node: prop.key }) : plainSynthKeyName(prop.key), patternSlotTarget(prop.value)])
        : null;
    if (!slots) return;
    for (const [key, inner] of slots) {
      if (!isDestructurePattern(inner)) continue;
      for (const value of values ??= readValues(aliasInit, source, new Set())) {
        if (value.type !== 'ObjectExpression' && value.type !== 'ArrayExpression') continue;
        const paired = containerSlotValues(value, key);
        const readSlots = paired.length === 1 && paired[0] === value ? containerSlotNodes(value) : paired;
        for (const slot of readSlots) {
          for (const held of readValues(aliasInit, slot, new Set())) {
            const ctorName = realmGlobalName(programNode, held) ?? entryToGlobalHint(pureEntryOf(held));
            if (ctorName && inner.type === 'ObjectPattern') stampLeavesReadBack({ inner, ctorName });
            else stampCtorStaticReadThroughSlot(inner, held, retainedReads);
          }
        }
      }
    }
  }

  // A static retained under a literal wrapper reads the substituted constructor itself.
  // Its namespace supplies that static; an intrinsic property needs only the narrow entry.
  function stampLeavesReadBack({ inner, ctorName }) {
    if (!hasNarrowEntry(ctorName)) return;
    for (const leaf of inner.properties) {
      if (leaf.type !== 'Property' && leaf.type !== 'ObjectProperty') continue;
      const staticName = leaf.computed ? null : plainSynthKeyName(leaf.key);
      if (staticName === null || hasOwnStaticDefinition(ctorName, staticName)) {
        heldInSlot.add(ctorName);
        return;
      }
    }
  }

  // A plain binding holds the installed value; a destructured one holds its paired slot. Keep the
  // pattern beside that value so the canonical reader answers the pairing once the source resolves.
  function recordPatternAlias(pattern, source, at, assignment = false, keyAlias = assignment) {
    let step = peelNestedSequenceExpressions(source).tail;
    let chained = null;
    let links = null;
    while (step?.type === 'AssignmentExpression' && step.operator === '=') {
      if (chainedAssignValues.has(step)) {
        step = chainedAssignValues.get(step);
        break;
      }
      (links ??= []).push(step);
      const left = unwrapRuntimeExpr(step.left);
      if (left) (chained ??= []).push(left);
      step = peelNestedSequenceExpressions(step.right).tail;
    }
    source = step;
    if (links) for (const link of links) chainedAssignValues.set(link, source);
    if ((chained || source && chainedLiteralTargets.has(source))
      && (source?.type === 'ObjectExpression' || source?.type === 'ArrayExpression')) {
      let targets = chainedLiteralTargets.get(source);
      if (!targets) chainedLiteralTargets.set(source, targets = new Map());
      function addTarget(node, isAssign, owner) {
        if (!targets.has(node)) targets.set(node, { node, assignment: isAssign, owner });
      }
      if (pattern && (pattern.type === 'Identifier' || isMemberAccessNode(pattern))) addTarget(pattern, assignment, at);
      if (chained) for (const target of chained) addTarget(target, true, null);
    }
    if (isDestructurePattern(pattern) && source) {
      patternReceiverSlotNodes(pattern, source, null, { preservesBody: true, restSources, restValues });
      retainedPatterns.push([pattern, source]);
    }
    if (source) walkPatternIdentifiers(pattern, id => {
      recordAliasInit(
        id.name,
        pattern.type === 'Identifier' ? source : { pattern, source },
        at,
        assignment ? id : null,
        keyAlias && (pattern.type === 'Identifier' || pattern.type === 'ArrayPattern'),
      );
    });
  }
  // what a node's own SHAPE settles about the names under it, before the subtree is walked. the
  // WRITE-position patterns first: every identifier one of them holds names a slot being written,
  // which `walkPatternIdentifiers` enumerates exactly (a default's VALUE is a read and stays out)
  // eslint-disable-next-line max-statements -- declaration counts and value records must share the same scope facts
  function recordNodeShapeFacts(node, frame, declared) {
    const { type } = node;
    if (type === 'SpreadElement' && frame?.parentType === 'ObjectExpression') literalCopySources.push(node.argument);
    if (declared) {
      const { own, named } = declarationScopesOf(node, frame);
      for (const id of declared) {
        const owner = id === node.id ? named : own;
        let counts = bindingCounts.get(id.name);
        if (!counts) bindingCounts.set(id.name, counts = new Map());
        counts.set(owner, (counts.get(owner) ?? 0) + 1);
      }
    }
    if (FUNCTION_LIKE_NODE_TYPES.has(type)) {
      parameterHosts.set(node, { node, frame });
    }
    const patterns = type === 'VariableDeclarator' ? [node.id]
      : type === 'AssignmentExpression' || type === 'ForOfStatement' || type === 'ForInStatement' ? [node.left]
      : type === 'CatchClause' ? [node.param]
      : FUNCTION_LIKE_NODE_TYPES.has(type) ? node.params ?? [] : [];
    if (node.argument && isMemberMutationContext(node.argument, node)) patterns.push(node.argument);
    for (const pattern of patterns) {
      if (isDestructurePattern(pattern)) walkPatternIdentifiers(pattern, id => writeTargetRefs.add(id));
      const targets = [];
      collectForXWriteMembers(pattern, targets);
      // A member head stores iteration provenance in its actual target. Like an ordinary member
      // write, it exposes the source only when the target or its containing object is handed out.
      if (type === 'ForOfStatement') for (const target of targets) {
        hasOpaqueIteration = true;
        fileSlotWrite(target, { opaqueSource: node.right }, frame);
      }
      // ... and a member a destructuring ASSIGNMENT stores into holds the slot of its right side the
      // pattern pairs it with
      if (type === 'AssignmentExpression' && isDestructurePattern(pattern)) {
        for (const [target, value] of patternMemberTargetPairs(pattern, unwrapRuntimeExpr(node.right))) {
          fileSlotWrite(target, value, frame);
        }
      }
      for (const target of targets) {
        // A plain write or delete does not invoke the getter. An update or compound assignment does.
        if (!node.operator || node.operator === '=' || node.operator === 'delete') writeTargetRefs.add(target);
        const root = runtimeChainRoot(target);
        if (root?.type === 'Identifier') {
          let writes = callablePropertyWrites.get(root.name);
          if (!writes) callablePropertyWrites.set(root.name, writes = []);
          // A write under a different own slot leaves the namespace's mutator callable.
          if (root.name === 'Object' || root.name === 'Reflect') {
            const key = memberChainKeys(target).keys[0] ?? MUTATED_MEMBERS_UNKNOWN;
            (writtenMutatorSlots ??= new Set()).add(mutatedStaticKey(root.name, key));
          }
          writes.push({
            target,
            site: node,
            value: type === 'AssignmentExpression' && VALUE_FLOW_ASSIGN_OPS.has(node.operator) ? node.right : null,
            scopes: frame?.scopes ?? [],
            statement: frame?.parentNode,
          });
        }
      }
    }
    // ... the names it reads THROUGH rather than bare: a member reads through its owner, and so does
    // a destructuring SOURCE whenever the pattern NAMES every slot it takes - `const { k: { of } } = c`
    // selects the same slot `c.k.of` selects and is no less attributable, so counting it a BARE read
    // released every write into that container. the walk is top-down, so a chain's own node is seen
    // before the root it navigates
    switch (type) {
      case 'ObjectProperty':
      case 'Property':
        hasPrototypeSetter ||= frame?.parentType === 'ObjectPattern' && foldedPropertyKeyName(node) === 'setPrototypeOf';
        break;
      case 'MemberExpression':
      case 'OptionalMemberExpression': {
        memberUses.push(node);
        const owner = unwrapRuntimeExpr(node.object);
        if (owner?.type === 'Identifier') memberObjects.add(owner);
        else if (owner?.type === 'ThisExpression' && owner !== node.object
          || owner?.computed && isMemberAccessNode(owner) && staticMemberKeyName(owner) === null) memberReaders.set(owner, node);
        // ... the key read off it travels too: a selecting root is held only for a read of one of the
        // constructor's OWN statics (below)
        const readKey = staticMemberKeyName(node) ?? (node.computed ? computedKeyStaticName(node.property) : null);
        hasPrototypeSetter ||= readKey === 'setPrototypeOf';
        if (preserveRealmReads && node.computed && readKey !== null
          && POSSIBLE_GLOBAL_OBJECTS.has(readKey) && mayHaveSideEffects(node.property)) {
          (effectfulRealmReaders ??= []).push(node);
        }
        if (readKey === null && owner?.type === 'Identifier' && privateNameSpelling(node.property) === null) {
          unreadableOwnerNames.add(owner.name);
          unreadableOwnerRefs.push(owner);
        }
        // Record an unknown selection after its key's effects. The completed alias graph decides
        // whether the key folds; the read's consumer decides whether the selected value escapes.
        if (node.computed && readKey === null && !isMemberWriteOnlyContext(node, frame?.parentNode)) opaqueReads.set(node, null);
        // the VALUE the read lands on: an effect prefix ahead of the receiver runs where the read stands
        // and names nothing, so every verdict below is the tail's
        const valueOwner = peelReceiverSequenceTail(owner);
        const opaqueOnly = !isMemberAccessNode(valueOwner) || !isKnownGlobalName(escapeStampedName(valueOwner));
        // ... and whether pure can guard the read on the call it reads off: only a receiver that IS the
        // call - an effect prefix ahead of it runs once inside the captured receiver - with no live `?.`
        // the guard cannot absorb, the bail rule of `planGuardedStaticNarrow` for a call, which has no
        // identifier hop of its own to re-read
        const hops = isCallShape(unwrapRuntimeExpr(valueOwner)) ? ownChainOptionalObjects(node) : null;
        const guardable = !!hops && (!hops.length || (hops.length === 1 && !!node.optional));
        // Ordinary instance and user-defined keys cannot retain a constructor's static family.
        if (!opaqueOnly || readKey === null || hasStaticDefinitionKey(readKey)) {
          // A retained this.#field reads the static from its stored value. A pure
          // constructor installed there must carry the method even before the first write.
          if (isMemberAccessNode(valueOwner) && valueOwner.object.type === 'ThisExpression') {
            const key = privateNameSpelling(valueOwner.property);
            const scopes = frame?.scopes;
            const ownerClass = key && scopes?.[privateSlotOwnerIndex(scopes, key)];
            const field = ownerClass && privateStaticSlotMember(ownerClass, key);
            if (field) for (const value of memberSlotValues(field)) {
              memberReceivers.push([value, null, readKey, true, false, false, node, false, true]);
            }
          }
          const heritage = heritageStaticReceiver(valueOwner, readKey, frame);
          if (heritage) memberReceivers.push([heritage, null, readKey, true, false, false, node]);
          else {
            const guardRenders = bareReceiverGuardRenders(node, invokingCalls.get(node));
            memberReceivers.push([valueOwner, null, readKey, opaqueOnly, guardable, guardRenders, node]);
          }
        }
        break;
      }
      // ... and an `in` test probes the key it spells off its right operand as a read of that key does
      case 'BinaryExpression': {
        if (node.operator !== 'in' || node.left.type === 'PrivateName') break;
        const readKey = computedKeyStaticName(node.left);
        const valueOwner = peelReceiverSequenceTail(unwrapRuntimeExpr(node.right));
        const opaqueOnly = !isMemberAccessNode(valueOwner) || !isKnownGlobalName(escapeStampedName(valueOwner));
        // ... a key the fold cannot name tests each key it may evaluate to, as its member spelling
        // reads them - and one naming none, every static (`presenceTests`)
        const member = readKey === null ? { type: 'MemberExpression', object: valueOwner, property: node.left, computed: true } : null;
        if (member) presenceTests.push(member);
        else if (preserveRealmReads && (optedOutNodes?.has(node) || isOptedOut?.(valueOwner))) {
          propertyProbes.push([valueOwner, node.left]);
        }
        if (!opaqueOnly || readKey === null || hasStaticDefinitionKey(readKey)) {
          memberReceivers.push([valueOwner, null, readKey, opaqueOnly, false, false, member]);
        }
        break;
      }
      case 'VariableDeclarator':
      case 'AssignmentExpression':
        recordPatternReceivers(
          type === 'VariableDeclarator' ? node.id : node.left,
          unwrapRuntimeExpr(type === 'VariableDeclarator' ? node.init : node.right),
          {
            guardsIdentity: true,
            keepsSelectedReceiver: type === 'AssignmentExpression' && frame?.parentType !== 'ExpressionStatement',
            assignment: type === 'AssignmentExpression',
            frame,
          },
        );
        break;
      // ... and a for-of head destructures each element of the literal it iterates
      case 'ForOfStatement': {
        const head = node.left?.type === 'VariableDeclaration' ? node.left.declarations[0]?.id : node.left;
        const iterated = unwrapRuntimeExpr(node.right);
        if (isDestructurePattern(head) && iterated?.type === 'ArrayExpression') {
          for (const element of iterated.elements) {
            if (element?.type !== 'SpreadElement') {
              recordPatternReceivers(head, unwrapRuntimeExpr(element), { rawRead: true, belowSource: true, frame });
            }
          }
        }
        break;
      }
      // ... and a DEFAULT's pattern reads its receivers off the default the way a declarator's does
      case 'AssignmentPattern':
        patternReceiverSlotNodes(node.left, node.right, null, { preservesBody: true, restSources, restValues });
        recordPatternReceivers(node.left, unwrapRuntimeExpr(node.right), { keepsCallRead: true, belowSource: true, frame });
        break;
      case 'WithStatement':
        hasWithStatement = true;
        break;
    }
    if (type === 'AssignmentExpression' || type === 'UpdateExpression'
      || (type === 'ForOfStatement' || type === 'ForInStatement')
        && (node.left?.type !== 'VariableDeclaration' || node.left.kind === 'var')) {
      const writeScopes = type === 'ForOfStatement' || type === 'ForInStatement'
        ? [...frame?.scopes ?? [], node] : frame?.scopes ?? [];
      walkWrittenIdentifiers(node, (id, depth, wrapped) => {
        if (wrapped) wrappedWriteNames.add(id.name);
        pushMultimap(reassignedCallableWrites ??= new Map(), id.name, { id, scopes: writeScopes });
      });
    } else if (type === 'VariableDeclarator' && frame?.parentNode?.kind === 'var' && isDestructurePattern(node.id)) {
      const writeScopes = frame?.scopes ?? [];
      walkPatternIdentifiers(node.id, id => pushMultimap(reassignedCallableWrites ??= new Map(), id.name, { id, scopes: writeScopes }));
    }
    if (type === 'FunctionDeclaration' && isApplyForwarderFunction(node)
      && (frame?.parentType === 'Program' || frame?.parentType === 'ExportNamedDeclaration'
        || frame?.parentType === 'ExportDefaultDeclaration' || frame?.parentType === 'StaticBlock'
        || frame?.parentType === 'BlockStatement'
          && frame.scopes.some(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type) && scope.body === frame.parentNode))) {
      (applyForwarders ??= new Set()).add(node);
    }
    // ... and the construct a name of this file's own stands for - the function a call arm reads the
    // parameters of, the class a `new` runs the constructor of. recorded with the scope that binds
    // it, so a reference resolves the one its own chain reaches; a write records the chain it was
    // spelled in and resolves to its binding once the declarations are whole
    const bound = type === 'FunctionDeclaration' || type === 'ClassDeclaration' || type === 'VariableDeclarator' ? node.id
      : type === 'AssignmentExpression' ? unwrapRuntimeExpr(node.left) : null;
    if (bound?.type !== 'Identifier') return;
    // ... and a FUNCTION declaration binds its name to the function the same way a class does: what
    // it returns leaves wherever the name does, and without the hop the escape walk stopped at the
    // name. the class arm of the switch spells its own; this shape has no declarator to carry it
    if (type === 'FunctionDeclaration') recordAliasInit(bound.name, node, declarationScopesOf(node, frame).named);
    const value = unwrapRuntimeExpr(type === 'FunctionDeclaration' || type === 'ClassDeclaration' ? node : node.right ?? node.init);
    // ... a name bound to another NAME is an alias of whatever that one stands for, and the call
    // arms follow the hop rather than stopping at the first name that holds no function
    const carried = isLocalCallableValue(value) || value?.type === 'Identifier' || value?.type === 'ObjectExpression'
      || isMemberAccessNode(value) ? value : null;
    let entries = localCallables.get(bound.name);
    if (!entries) localCallables.set(bound.name, entries = []);
    const scope = type === 'AssignmentExpression' ? undefined
      : type === 'VariableDeclarator' ? declarationScopesOf(node, frame).own : declarationScopesOf(node, frame).named;
    // ... with what the entry holds, which a call through the name may not reach (`localCallableOf`)
    entries.push({ value: carried, held: value, scope, scopes: frame?.scopes ?? [] });
    if (type === 'VariableDeclarator' && value?.type === 'Identifier') ownerAliasReads.set(value, { name: bound.name, owner: scope });
  }
  // ... and what a REFERENCE settles: a write TARGET spells its name without reading it, and the
  // release gate below reads exactly the bare-read flag, so counting a target a read handed out every
  // value the file put into that binding. the member root of a one-key write and a pattern SLOT are
  // the same position
  // ... and so does a `void` operand: the read happens and its value is DISCARDED on the spot, so it
  // reaches no one - as accounted for as a member read, and counted bare it let the whole family go
  function recordIdentifierReference(node, frame) {
    // The shared walk sees every arguments spelling, including nested functions and type slots.
    // Only those containing functions need the body/parameter scan; definition-time keys can
    // make this set wider than that scan, so positive candidates still use its exact answer.
    if (node.name === 'arguments') {
      const scopes = frame?.scopes;
      if (scopes) for (const scope of scopes) {
        if (FUNCTION_LIKE_NODE_TYPES.has(scope.type)) argumentsHosts.add(scope);
      }
    } else if (node.name === 'require') hasRequireName = true;
    if (frame?.underTypeAnnotation || isNonReferencePosition(frame?.parentNode, node)
      || isBindingPosition(frame?.parentNode, node)) return;
    const discarded = frame?.parentNode?.type === 'UnaryExpression' && frame.parentNode.operator === 'void';
    if (!writeTargetRefs.has(node) && !discarded) {
      if (memberObjects.has(node)) {
        readsThrough.add(node.name);
        readsThroughRefs.push(node);
      } else bareRefsForName(node.name).push(node);
      const parent = frame?.parentNode;
      if (CLASS_NODE_TYPES.has(parent?.type) && parent.superClass === node) heritageRefs.set(node, parent);
    }
    nameUses.push(node);
    referenceScopes.set(node, frame?.scopes ?? []);
  }
  function noteExportedNames(declaration) {
    for (const id of exportedValues(declaration)) if (id?.type === 'Identifier') {
      nonCalleeNameUses.add(id.name);
      exportedCallableNames.add(id.name);
    }
  }

  // the receiver of a STATIC context's `super.X` - its class's heritage - and of its `this.X`, a member
  // or a pattern slot, where the class defines no own static X. the read side names that heritage only
  // where it is one constructor (`buildSuperStaticMeta`) and reads raw off anything else, so the read is
  // asked of the heritage: `super` itself is one value, which the census took as served
  function heritageStaticReceiver(owner, readKey, frame) {
    if (owner?.type !== 'Super' && owner?.type !== 'ThisExpression') return null;
    const classNode = heritageStaticMembers.get(frame?.thisOwner);
    if (!classNode || (owner.type === 'ThisExpression' && readKey !== null && classStaticSlotMember(classNode, readKey))) return null;
    return peelReceiverSequenceTail(unwrapRuntimeExpr(classNode.superClass));
  }
  // the receivers a pattern (or a plain name) takes off its source: a name read for every slot, a
  // constructor stored whole off a member chain - reads through the binding it lands in are never
  // resolved past a guarded realm, so the entry it takes has to carry the statics itself - and each
  // slot the pattern reads, off a receiver or off the invocation it stands on, at the LEVEL it reads
  // from (`{ g: { groupBy } } = K` reads `groupBy` off `K.g`). `guardsIdentity`: the census predicts a
  // default-free slot's identity guard on a declarator or assignment, never on a for-of head or a
  // parameter default. Claims may additionally guard scalar defaults; this census conservatively
  // holds their source to the entry carrying the static. `belowSource`: the source is a
  // DEFAULT or a for-of element, which stands below the host's own source (`rawReads`)
  function recordPatternReceivers(pattern, source, {
    guardsIdentity = false,
    keepsCallRead = false,
    keepsSelectedReceiver = false,
    belowSource = false,
    rawRead = false,
    globalRead = false,
    assignment = false,
    frame = null,
  } = {}) {
    if (source?.type === 'Identifier' && pattern?.type === 'ObjectPattern'
      && pattern.properties.every(prop => !prop.computed && prop.value?.type === 'ObjectPattern'
        && prop.value.properties.every(child => !child.computed && child.value?.type === 'Identifier'))) {
      (nestedPatternSources ??= new WeakSet()).add(source);
    }
    if (source?.type === 'Identifier' && isDestructurePattern(pattern) && patternNamesEverySlot(pattern)) {
      memberObjects.add(source);
    } else if ((isDestructurePattern(pattern) || pattern?.type === 'Identifier') && isMemberAccessNode(source)
      && isKnownGlobalName(escapeStampedName(source))) {
      memberReceivers.push([source]);
    }
    if (!isDestructurePattern(pattern)) return;
    for (const slot of patternReceiverSlotNodes(pattern, source, null, { includeNestedReceivers: true, preservesBody: true })) {
      if (isKnownGlobalName(escapeStampedName(slot))) memberReceivers.push([source, slot]);
    }
    const levels = new Map();
    // ... and on the host's own level the guard renders only where the read can stand alone in source
    // order: the sole read, or an END of a rest-free pattern (`planGuardedDestructureNarrow` detaches
    // it beside the host). a MIDDLE one splits only when every sibling is guarded too, which this walk
    // cannot tell - its receiver is held to the entry that carries the static instead
    const props = pattern.properties?.filter(item => !isRestProperty(item)) ?? [];
    const rested = props.length !== (pattern.properties?.length ?? 0);
    function hostGuardsSlot(slot) {
      if (!props.includes(slot) || props.length === 1) return true;
      return !rested && patternEdgeSide(pattern, slot) !== null;
    }
    const opaqueKeys = [];
    const selections = keepsSelectedReceiver ? null : [];
    const rawReads = new Set();
    const positionalReads = new Set();
    const defaultReceivers = globalRead ? new Set() : null;
    // ... a static context's `this` reads its class's statics, and its heritage's where the class defines
    // none: the pattern pairs against that heritage, as a member read of `this` does
    const thisClass = source?.type === 'ThisExpression' ? heritageStaticMembers.get(frame?.thisOwner) : null;
    const paired = thisClass ? heritageStaticReceiver(source, null, frame) : source;
    // The independent default channel remembers its outer key for the completed census.
    const defaultKey = belowSource && isPropertyNode(frame?.parentNode) && frame.parentNode.computed ? frame.parentNode.key : null;
    patternReceiverSlotNodes(pattern, paired, null, {
      includeNestedReceivers: true,
      includeBindings: true,
      preservesBody: true,
      readsThrough: true,
      keepsSelectedReceiver,
      slotReceivers: levels,
      opaqueKeys,
      selectionLevels: selections,
      rawReads,
      positionalReads,
      defaultReceivers,
      belowSource,
    });
    for (const [slot, receivers] of levels) for (const receiver of receivers) {
      const key = foldedPropertyKeyName(slot);
      if (thisClass && receiver === paired && key !== null && classStaticSlotMember(thisClass, key)) continue;
      memberReceivers.push([
        receiver,
        null,
        key,
        true,
        false,
        !thisClass && guardsIdentity && slot.value?.type !== 'AssignmentPattern' && hostGuardsSlot(slot),
        null,
        keepsCallRead,
        rawRead || rawReads.has(slot) || assignment && isDestructurePattern(slot.value) && patternHasAnyDefault(slot.value),
        slot,
        positionalReads.has(slot),
        defaultKey,
        globalRead && !defaultReceivers.has(receiver),
      ]);
    }
    // ... and a SELECTION the host does not keep whole hands the pattern one arm per run: pure mirrors an
    // arm naming one constructor, while a NAME or a container slot holding several values - a for-of head,
    // a name a selection or a write set (`const { groupBy } = M || Object`), a slot a write set (`box.M ||
    // Object`) - stays as written, spelled as the arm or in a container arm's slot, and its slots read off
    // whatever it holds: the receiver of those slots, which no host guards and no kept call stands for - on
    // the host's level and on each level a literal pairs below it (`{ W: { groupBy } } = { W: M || Object }`),
    // an arm's literal included, which the pairing hands back (`selectionLevels`). a CALL arm reads its slots
    // off what the call returns, as the call alone as the source does (`pick() || Set`)
    if (selections) for (const { pattern: level, rhs, inDefault } of selections) {
      for (const arm of flattenBranchingValueNodes([rhs])) {
        if (!isReceiverShapedNode(arm) && !isCallShape(arm) && arm.type !== 'ObjectExpression' && arm.type !== 'ArrayExpression') continue;
        const armLevels = new Map();
        const armDefaults = globalRead && !inDefault ? new Set() : null;
        patternReceiverSlotNodes(level, arm, null, {
          includeNestedReceivers: true,
          includeBindings: true,
          preservesBody: true,
          readsThrough: true,
          slotReceivers: armLevels,
          selectionLevels: selections,
          opaqueKeys,
          defaultReceivers: armDefaults,
          inDefault,
        });
        for (const [slot, receivers] of armLevels) for (const receiver of receivers) {
          const thrownRead = globalRead && !inDefault && !armDefaults?.has(receiver);
          memberReceivers.push([
            receiver,
            null,
            foldedPropertyKeyName(slot),
            true,
            false,
            false,
            null,
            false,
            thrownRead,
            slot,
            false,
            null,
            thrownRead,
          ]);
        }
      }
    }
    // ... and a computed key the pairing cannot name selects the slot the member spelling `receiver[key]`
    // does: recorded as that read - an opaque selection, and a read of each key it may fold to - for the
    // key canon to judge once the graph is complete. no host guards a read whose key it cannot name
    for (const { receiver, key, prop, inDefault } of opaqueKeys) {
      const member = { type: 'MemberExpression', object: receiver, property: key, computed: true };
      opaqueReads.set(member, null);
      const thrownRead = globalRead && !inDefault;
      memberReceivers.push([
        receiver,
        null,
        null,
        true,
        false,
        false,
        member,
        keepsCallRead,
        thrownRead,
        prop,
        false,
        null,
        thrownRead,
      ]);
    }
  }
  // the call is recorded here and read once the walk is over: which function it invokes and what
  // reaches each parameter are the invocation canon's answers, and the canon asks binding facts
  // the walk is still collecting. a `super(...)` names its class through the scope chain alone
  function recordInvocation(node, frame) {
    referenceScopes.set(node, frame?.scopes ?? []);
    if (frame?.parentType === 'ExpressionStatement'
      || frame?.parentNode?.type === 'UnaryExpression' && frame.parentNode.operator === 'void') unreadCallResults.add(node);
    const callee = unwrapRuntimeExpr(node.callee ?? node.tag);
    if (node.type === 'NewExpression' && callee?.type === 'Identifier') constructedRefs.set(callee, frame?.parentNode);
    if (callee?.type === 'Super') referenceScopes.set(callee, frame?.scopes ?? []);
    if (node.type !== 'NewExpression' && isMemberAccessNode(callee)) invokingCalls.set(callee, node);
    if (!hasPrototypeSetter && callee?.type === 'Identifier' && callee.name === 'require') {
      hasPrototypeSetter = !!requireCallSource(node)?.includes('/set-prototype-of');
    }
    if (!hasBind && isMemberAccessNode(callee)) hasBind = memberKeyName(callee) === 'bind';
    callNodes.push(node);
  }

  // the first visited node IS the program: every table this walk fills is keyed by it, so the whole
  // registration is one step of the visit rather than a dozen
  function registerProgramTables(node) {
    programNode = node;
    resetProgramApplyForwarders(node);
    LOCAL_MEMBER_CALLEES.set(node, memberCallees);
    PARAMETER_STATIC_SOURCES.set(node, parameterSources);
    ESCAPE_CENSUS.set(node, census = {
      boundCalls,
      maySkipInvokedBody,
      hasEval: () => bareReadRefs.has('eval'),
      computedConstructorRead,
      thisReaders,
      localCallee: value => calleeFunctionOf(value, localCallables, sharedCallableScope()),
      parameterCalls: fn => callableScopeFacts?.parameterCallSites.get(fn),
      unreferencedFunction: fn => fn.type === 'FunctionDeclaration' && fn.id && !bareReadRefs.has(fn.id.name)
        && readsAreLocal(fn.id.name, sharedCallableScope().sourcePath(fn)),
    });
    ESCAPED_CTOR_NAMES.set(node, ctorNames);
    CTOR_ALIAS_INITS.set(node, aliasInit);
    CENSUS_STATIC_RECEIVERS.delete(node);
    CENSUS_KEY_NAMES.set(node, (key, requireServed = false, { knownArms = false } = {}) => censusKeyNames(key, 0, requireServed, {
      served: true,
      knownArms,
    }));
    CENSUS_ENUM_RECEIVERS.set(node, { blocks: enumBlocks, owns: (member, reverse = false) => enumMemberKey(member, true, reverse) });
    RECORDED_MUTATION_ROOTS.delete(node);
    ALIAS_SCOPE_FACTS.set(aliasInit, {
      declarations,
      referenceScopes,
      staticInitializers,
      outerEvaluatedOwners,
      definitionTimeOwners,
      callCallees,
      passthrough,
      returnedWriteValue,
      pureEntryOf,
      censusKey: censusResolveKey,
      scopeIds: new Map([[null, 0]]),
    });
    GLOBAL_ONLY_CTOR_NAMES.set(node, globalOnly);
    HELD_CTOR_NAMES.set(node, heldInSlot);
    WRITTEN_SLOT_VALUES.set(node, written);
    storedGlobalFacts(written).scope = { programNode: node, aliases: aliasInit };
    UNROOTED_WRITE_KEYS.set(node, unrootedKeys);
    ESCAPED_CONTAINER_NAMES.set(node, new Set());
    REALM_CTOR_REFS.set(node, classifyRealmReference);
    PASSTHROUGH_CALL_VALUES.set(node, passthrough);
    CALL_CALLEES.set(node, callCallees);
    CALL_BUILTINS.set(node, builtinCallees);
    CENSUS_FINALIZATION.set(node, finalize);
  }

  // a NAMED export makes its bindings readable from OUTSIDE, which is the standing a bare read
  // gives a container here: whatever an importer navigates through it, this walk cannot follow.
  // a re-export (`export { x } from 'm'`) names no binding of this file at all, and a type-only one
  // no value
  function recordNamedExport(node, frame) {
    if (node.source || node.exportKind === 'type') return;
    const { specifiers } = node;
    if (specifiers) for (const specifier of specifiers) {
      if (specifier.local?.type !== 'Identifier' || specifier.exportKind === 'type') continue;
      bareRefsForName(specifier.local.name);
      nonCalleeNameUses.add(specifier.local.name);
      exportedCallableNames.add(specifier.local.name);
      // ... and the VALUE goes with the binding: an importer reads whatever this name holds, so a
      // constructor reaching it is handed out exactly as one handed to a call is. the walk follows
      // the alias hops itself, so the reference is what escapes, never a re-derived leaf - resolved
      // in the export's own scopes, where a binding of a global's name holds the file's own value
      referenceScopes.set(specifier.local, frame?.scopes ?? []);
      exportedSpecifierLocals.push(specifier.local);
      escaped.add(specifier.local);
    }
    noteExportedNames(node.declaration);
    if (CENSUS_CONTAINER_TYPES.has(node.declaration?.type)) escaped.add(node.declaration);
    const exportedDeclarations = node.declaration?.declarations;
    if (exportedDeclarations) for (const declarator of exportedDeclarations) {
      const namedPattern = isDestructurePattern(declarator.id) && patternNamesEverySlot(declarator.id);
      walkPatternIdentifiers(declarator.id, id => {
        bareRefsForName(id.name);
        exportedDeclBindings.push({ id, scopes: frame?.scopes ?? [] });
        if (declarator.init && namedPattern) {
          referenceScopes.set(id, frame?.scopes ?? []);
          escaped.add(id);
        }
      });
      // ... but a DESTRUCTURING declarator hands out the SLOTS its pattern names, never the value
      // it took them from: `export const { k } = C` exports `C.k` and leaves `C` where it was.
      // the same export spelled through a specifier (`const { k } = C; export { k }`) already
      // answered that way, so counting the init here made one export answer two ways. a pattern
      // that cannot name every slot it takes - a rest element, a key it cannot fold - reaches
      // past the ones it spells and hands the container out after all
      // ... while an exported NAME hands out every value written to it, its initializer or none: an
      // importer reads the live binding (`export let P; P = Promise`)
      if (declarator.id.type === 'Identifier' || (declarator.init && !namedPattern)) {
        referenceScopes.set(declarator.id, frame?.scopes ?? []);
        escaped.add(declarator.id.type === 'Identifier' ? declarator.id : declarator.init);
      }
    }
    // ... and an exported FUNCTION hands out what it RETURNS, the way a method value does: an
    // importer calls it and reads the result, so the returns escape even though the function
    // itself is all this file spells
    if (node.declaration?.body) {
      for (const ret of calleeReturnStatements(node.declaration)) escaped.add(ret.argument);
    }
  }

  function recordIteratorStore(site, key, receiver, value) {
    const bare = unwrapRuntimeExpr(key);
    if (bare?.type === 'Identifier' || isMemberAccessNode(bare) && memberKeyName(bare) === 'iterator') {
      (iteratorStores ??= []).push({ site, key: bare, receiver, value });
    }
  }

  function iteratorReference(value) {
    return wksComputedKeyName(value) === 'iterator' || pureIteratorKey(value, pureEntryOf);
  }

  function recordMutatorIteratorStore(node, store) {
    if (store && !isBuiltinMutator(store)) return;
    const method = store?.method ?? (isMemberAccessNode(node.callee) && memberKeyName(node.callee));
    if (!OBJECT_MUTATORS.has(method) && !REFLECT_MUTATORS.has(method)) return;
    const args = store?.args ?? node.arguments;
    if (method === 'assign' || method === 'defineProperties') {
      for (const arg of args.slice(1)) {
        const properties = arg?.properties;
        if (properties) for (const prop of properties) {
          if (prop.computed) recordIteratorStore(node, prop.key, args[0], null);
        }
      }
    } else recordIteratorStore(node, args[1], mutatorTarget(method, args), null);
  }

  // eslint-disable-next-line max-statements -- one dispatch records pristine nodes and their scope facts
  function visit(node, frame) {
    if (!census) registerProgramTables(node);
    // Suppression covers a visitor's entire subtree; writes there still join the same census.
    if (optedOutNodes && (optedOutNodes.has(frame?.parentNode) || isOptedOut(node))) {
      optedOutNodes.add(node);
      if (preserveRealmReads && !hasDisabledConstructor) {
        const name = node.name ?? node.value;
        hasDisabledConstructor = typeof name === 'string' && (hasConstructorEntry(name) || POSSIBLE_GLOBAL_OBJECTS.has(name));
      }
    }
    // An identifier contributes only its reference facts; it declares no names or value shapes.
    if (node.type === 'Identifier') {
      recordIdentifierReference(node, frame);
      return;
    }
    // Literals carry no declarations, calls or reference facts; their parents record the value.
    if (frame?.underTypeAnnotation || PRIMITIVE_LITERAL_TYPES.has(node.type)) return;
    const declared = declaredIdentifierNodes(node);
    declarations.record(node, frame, null, declared);
    unaccountableDeclarations.record(node, frame, isUnaccountableNonParameter, declared);
    recordOuterEvaluatedRegion(node);
    recordNodeShapeFacts(node, frame, declared);
    switch (node.type) {
      case 'ImportDeclaration':
      case 'TSImportEqualsDeclaration':
        // Availability is conservative; pureEntryOf still checks the actual binding.
        if (pureImportSubpath(node.source?.value ?? tsImportEqualsRequireSource(node), packages)) {
          hasPureImports = true;
          hasPrototypeSetter ||= (node.source?.value ?? tsImportEqualsRequireSource(node)).includes('/set-prototype-of');
        }
        break;
      case 'CallExpression':
      case 'OptionalCallExpression':
      case 'NewExpression':
      case 'TaggedTemplateExpression':
        // which arguments come straight back is a question about the CALLEE, and the callee may be
        // a name this file binds further down - a hoisted declaration, or the const a call inside
        // another function sits above. only the finished walk holds every binding
        recordInvocation(node, frame);
        break;
      case 'AssignmentExpression': {
        // a write into a NAME is one more value that name holds - the write itself stays a tracked
        // position, but a reference reaching the name later travels through it. the peel below
        // answers nothing where no runtime value stands, and no arm claims that
        const target = unwrapRuntimeExpr(node.left);
        walkPatternIdentifiers(target, id => {
          const scopes = frame?.scopes ?? [];
          guardedAliases.add(id.name);
          guardedAliasTargets.push({ name: id.name, scopes });
          referenceScopes.set(id, scopes);
          nameWriteTargets.push({ target: id, scopes });
        });
        if (target?.type === 'MemberExpression' || target?.type === 'OptionalMemberExpression') {
          if (VALUE_FLOW_ASSIGN_OPS.has(node.operator) && memberKeyName(target) === '__proto__') (prototypeAssignments ??= []).push(node);
          if (target.computed) {
            recordIteratorStore(node, target.property, target.object, node.operator === '=' ? node.right : null);
          }
          fileSlotWrite(target, node.right, frame);
        } else recordPatternAlias(target, node.right, null, true, node.operator === '=');
        break;
      }
      // an enum block binds its name where `declarations` records it; an ambient one binds nothing
      case 'TSEnumDeclaration':
        if (node.id?.type === 'Identifier' && !isAmbientBindingShape(node, frame?.parentNode)) {
          let blocks = enumBlocks.get(node.id.name);
          if (!blocks) enumBlocks.set(node.id.name, blocks = []);
          blocks.push({ node, scope: declarationScopesOf(node, frame).named });
        }
        break;
      // a DECORATOR is handed the construct it hangs off - the class for a class, member and
      // parameter decorator alike - so whatever the decorator expression evaluates to can read and
      // call it. the same standing a JSX tag gives its component
      case 'ClassDeclaration':
      case 'ClassExpression':
        for (const member of node.body.body) {
          const value = member.type === 'StaticBlock' ? member : member.static && CLASS_FIELD_TYPES.has(member.type) && member.value;
          if (value) {
            const values = staticInitializers.get(node);
            if (values) values.push(value);
            else staticInitializers.set(node, [value]);
          }
        }
        if (node.id?.type === 'Identifier') recordAliasInit(node.id.name, node, declarationScopesOf(node, frame).named);
        noteTopLevelNames(node, frame);
        if (classCarriesDecorators(node)) escaped.add(node);
        if (node.superClass) {
          census.handedClasses ??= new WeakSet();
          for (const member of node.body.body) {
            if (member.static || member.type === 'StaticBlock') heritageStaticMembers.set(member, node);
            const value = unwrapRuntimeExpr(member.value);
            if (member.static && CLASS_DATA_FIELD_TYPES.has(member.type) && value?.type === 'FunctionExpression') {
              heritageStaticMembers.set(value, node);
            }
          }
        }
        break;
      case 'ThisExpression':
      case 'Super': {
        const owner = frame?.thisOwner;
        if (owner) {
          const fn = owner.type === 'MethodDefinition' ? owner.value : owner;
          const member = frame.parentNode.expression === node ? memberReaders.get(node) ?? frame.parentNode : frame.parentNode;
          if (preserveRealmReads && node.type === 'Super' && heritageStaticMembers.has(owner)
            && isMemberAccessNode(member) && unwrapRuntimeExpr(member.object) === node) {
            (census.staticSuperOwners ??= new Set()).add(heritageStaticMembers.get(owner));
          }
          const read = preserveRealmReads && node.type === 'ThisExpression' && heritageStaticMembers.has(owner)
            && isMemberAccessNode(member) && unwrapRuntimeExpr(member.object) === node;
          const key = read ? memberReadKeyName(member) ?? member : null;
          const keys = thisReaders.get(fn);
          if (key && (typeof key !== 'string' || hasStaticDefinitionKey(key))) {
            if (keys) keys.add(key);
            else thisReaders.set(fn, new Set([key]));
          } else if (keys === undefined) thisReaders.set(fn, null);
          if (node.type === 'ThisExpression' && !isMemberAccessNode(member)
            && !valueIsDroppedAt({ node, parentPath: { node: member } })) exposedThis.add(fn);
        }
        break;
      }
      // a JSX ELEMENT hands its component to a renderer - a caller this file does not spell - exactly
      // as a call argument hands its value to a callee. the desugared `createElement(C, props)`
      // spelling already escaped through the call arm, so one source spelled two ways answered twice
      case 'JSXOpeningElement': {
        const tag = jsxTagNameRoot(node.name);
        // ... the COMPONENT, which a member tag does not name: `<Map.Provider />` hands out the value
        // of that member read, exactly as `createElement(Map.Provider, props)` does, and the root is
        // read on the way there like any other receiver. stamping the root for both spellings gave
        // one source two answers - the desugared twin's, and a whole family for the tag
        // pure leaves the JSX spelling untouched, so this reference never hands out its minted
        // constructor. global still patches the binding the renderer receives. the same walk
        // follows a local component's defaults and returns for both flavors below
        if (tag === node.name && jsxIdentifierReferencesBinding(tag, node)) {
          referenceScopes.set(tag, frame?.scopes ?? []);
          jsxEscaped.push(tag);
        }
        break;
      }
      // an expression in a JSX prop or child is passed to the renderer as a VALUE. unlike the
      // tag-name spelling, pure rewrites it, so both flavors must carry its reachable statics
      case 'JSXExpressionContainer': escaped.add(node.expression); break;
      // an exported NAME is read by importers this walk never sees, and a construct read that way is
      // one they can call with values of their own - the same standing a bare read gives a container
      case 'ExportDefaultDeclaration':
        noteExportedNames(node.declaration);
        escaped.add(node.declaration);
        break;
      case 'ExportNamedDeclaration': recordNamedExport(node, frame); break;
      case 'FunctionDeclaration':
        noteTopLevelNames(node, frame);
        break;
      // the alias hops an escape may travel through, joined in `result`
      case 'VariableDeclarator':
        {
          const bindsIn = declarationScopesOf(node, frame).enclosing;
          const method = frame?.thisOwner;
          if (method && preserveRealmReads && heritageStaticMembers.has(method) && frame.parentNode.kind === 'const'
            && node.id.type === 'Identifier' && unwrapRuntimeExpr(node.init)?.type === 'ThisExpression') {
            (census.thisCaptures ??= []).push([node, method.value ?? method, heritageStaticMembers.get(method)]);
          }
          if (!node.init && node.id?.type === 'Identifier') {
            let named = uninitializedDeclarations.get(bindsIn);
            if (!named) uninitializedDeclarations.set(bindsIn, named = new Map());
            named.set(node.id.name, node);
          }
          const guarded = isGuardedAliasingWrite({
            node,
            kind: frame?.parentNode?.kind,
            ownerNode: frame?.scopes?.findLast(scope => isVarScopeBoundary(scope.type)),
          });
          if (guarded) walkPatternIdentifiers(node.id, id => {
            guardedAliases.add(id.name);
            guardedAliasTargets.push({ name: id.name, owner: bindsIn });
          });
          if (preserveRealmReads && !selectedInits && node.id.type === 'Identifier' && presenceCtorSelection(node.init)) {
            (presenceSelections ??= new Set()).add(node);
          }
          recordPatternAlias(node.id, selectedInits?.get(unwrapRuntimeExpr(node.init)) ?? node.init, bindsIn, false, !guarded);
          noteTopLevelNames(node, frame);
        }
        break;
      case 'UpdateExpression': {
        const target = unwrapRuntimeExpr(node.argument);
        if (target?.type === 'Identifier') {
          const scopes = frame?.scopes ?? [];
          guardedAliases.add(target.name);
          guardedAliasTargets.push({ name: target.name, scopes });
          referenceScopes.set(target, scopes);
          updateTargets.push(target);
        } else fileSlotWrite(node.argument, null, frame);
        break;
      }
      case 'UnaryExpression':
        if (node.operator === 'delete') {
          const member = unwrapRuntimeExpr(node.argument);
          if (isMemberAccessNode(member) && member.computed) {
            recordIteratorStore(node, member.property, member.object, null);
          }
          fileSlotWrite(node.argument, null, frame);
        }
        break;
      case 'SpreadElement': census.arrayIteration = true; break;
      // a for-of HEAD binds against the ELEMENT the iterated literal spells: its
      // declarator carries no init, so the declarator case above records nothing for it, and an
      // escape reaching the binding would stop at a name this graph never heard of
      case 'ForOfStatement': {
        census.arrayIteration = true;
        const declaration = node.left.type === 'VariableDeclaration' ? node.left.declarations[0] : null;
        const head = unwrapRuntimeExpr(declaration?.id ?? node.left);
        const scopes = [...frame?.scopes ?? [], node];
        // Lexical declarations belong to the loop; an assignment keeps its existing owner.
        walkPatternIdentifiers(head, id => {
          referenceScopes.set(id, scopes);
          if (!declaration) {
            guardedAliases.add(id.name);
            guardedAliasTargets.push({ name: id.name, scopes });
          }
        });
        const headScope = declarationScopeIn(node.left.kind, scopes);
        // Only the value flows into the head; iterable effects stay at the untouched source.
        const iterable = { ...node, right: installedWriteValue(node.right) };
        const elements = forOfIterableElements(iterable);
        // Unknown elements still belong to the head binding. Iteration alone is not an escape.
        if (!elements) walkPatternIdentifiers(head, id => {
          hasOpaqueIteration = true;
          const entry = { opaqueSource: node.right, iterated: true };
          recordAliasInit(id.name, entry, headScope, declaration ? null : id);
          if (head === id) (iterationWrites ??= []).push({ head: id, entry });
        });
        if (elements) for (const element of elements) {
          recordPatternAlias(head, element, headScope, !declaration, head.type === 'ArrayPattern');
        }
        recordForXHead(node, frame);
        break;
      }
      // a for-IN head binds the KEY, never a value the iterated object holds - but the head is the
      // same declaration shape, and the census reads it through the same arm
      case 'ForInStatement': recordForXHead(node, frame); break;
      // a class DECLARATION binds its own name to a container whose statics a chain reads
      // (`class NS { static Base = Map }` then `NS.Base`) - the same slot the container census
      // indexes, and the only container shape no declarator init records

      case 'ThrowStatement':
        if (frame.throwHandler) {
          recordPatternAlias(frame.throwHandler.param, node.argument, frame.throwHandler);
          recordPatternReceivers(frame.throwHandler.param, node.argument, { rawRead: true, globalRead: true, belowSource: true, frame });
        } else escaped.add(node.argument);
        break;
      // a yield hands the value to the iterator's consumer
      case 'YieldExpression': escaped.add(node.argument); break;
      // a PLAIN-IDENTIFIER default (`function f(M = Ctor)`) is one more value the binding it names
      // can hold - a WRITE into that binding, not a hand-out - so it takes the deferred verdict a
      // slot write takes: released where the binding is read BARE or cannot be accounted for, which
      // is every parameter (the caller decides whether the default is ever taken) and kept where the
      // file's own binding is only ever read THROUGH a member. a DESTRUCTURE default (`{ x } = Ctor`)
      // stays unstamped - the mirror / guarded-narrow channels own it and resolve their own entries
      // (stamping it double-resolved the same source position to two entries). Its literal-wrapper
      // slots still owe native statics; collect every default here once, independently of its host.
      case 'AssignmentPattern':
        if (node.left?.type === 'Identifier') {
          slotWrites.push({
            name: node.left.name,
            value: node.right,
            scopes: frame?.scopes ?? [],
            defaultValue: true,
            host: frame?.scopes?.findLast(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type)),
            parameter: node,
          });
        } else if (isDestructurePattern(node.left)) retainedPatterns.push([node.left, node.right]);
        break;
    }
  }
  function importedProbeOwner(read) {
    if (!isMemberAccessNode(read)) return null;
    function keyOf(member) { return escapeStampedName(member, censusResolveKey); }
    const key = keyOf(read);
    if (!hasStaticDefinitions(key)) return null;
    const receivers = readValues(aliasInit, read.object, new Set());
    return receivers.some(receiver => POSSIBLE_GLOBAL_OBJECTS.has(entryToGlobalHint(pureEntryOf(receiver)))
      || POSSIBLE_GLOBAL_OBJECTS.has(importedRealmMember(receiver, keyOf, pureEntryOf))) ? key : null;
  }
  function staticArgumentOwner(actual, replaceable = false) {
    let value = actual?.type === 'Identifier' ? actual : peelCalleeValue(actual);
    if (optedOutNodes?.has(value)) return null;
    if (replaceable && value?.type === 'Identifier' && aliasInit.has(value.name)) {
      const held = heldOwner(value, sharedCallableScope());
      // An argument can override a parameter default; only ordinary aliases prove a single origin.
      if (held.links.every(([name, owner]) => !owner?.params?.some(param => patternBindsName(param, name)))) {
        value = held.unbound ?? held.owner ?? value;
        if (optedOutNodes?.has(value)) return null;
      }
    }
    const key = value?.type === 'Identifier' ? value.name : isMemberAccessNode(value) ? staticMemberKeyName(value) : null;
    if (!key || !(NATIVE_STATIC_OWNERS.has(key) || replaceable && hasConstructorEntry(key))) return null;
    return value.type === 'Identifier' ? classifyRealmReference(value) === 'proven' ? key : null
      : realmGlobalName(programNode, value) ?? importedRealmMember(value, staticMemberKeyName, pureEntryOf);
  }
  const writerParamNames = new Set();
  // Follow the same closed bindings as callee resolution. A local alias can capture a parameter
  // even when it has a default. A namesake in another scope owns a different parameter node.
  function possibleWriterSources(target) {
    for (const [name, scope] of heldOwner(target, sharedCallableScope()).links) {
      if (!writerParamNames.has(name)) continue;
      const param = scope?.params?.find(p => patternBindsName(p, name));
      const id = param?.type === 'AssignmentPattern' ? param.left : param;
      const sources = id && parameterSources.get(nodePositionKey(id) ?? id)?.possibleWrites;
      if (sources) return sources;
    }
    return null;
  }
  function parameterRealmName(argument) {
    const value = unwrapRuntimeExpr(argument);
    return value?.type === 'Identifier' && POSSIBLE_GLOBAL_OBJECTS.has(value.name)
      && !optedOutNodes?.has(argument) && !optedOutNodes?.has(value) && classifyRealmReference(value) === 'proven' ? value.name : null;
  }
  function noteStaticArgument(param, name, replaceable = false, call = null) {
    if (param?.type === 'AssignmentPattern') param = param.left;
    if (param?.type !== 'Identifier' || !name) return;
    const slot = nodePositionKey(param) ?? param;
    if (!parameterSources.has(slot)) parameterSources.set(slot, { guarded: new Set() });
    const source = parameterSources.get(slot);
    if (call) pushMultimap(source.writerCalls ??= new Map(), name, call);
    if (POSSIBLE_GLOBAL_OBJECTS.has(name)) source.realmArgument = true;
    else source.guarded?.add(name);
    if (replaceable) {
      census.possibleWriterSources = possibleWriterSources;
      writerParamNames.add(param.name);
      (source.possibleWrites ??= new Set()).add(name);
    }
  }

  // A mixed parameter may call a real mutator on some invocations and a user method on others.
  // Its possible write must not turn the user method into a proven builtin.
  let mutatorOwners;
  function possibleMutator(member) {
    // An extracted method keeps the receiver from its declaration scope.
    if (member?.type === 'Identifier') {
      if (!aliasInit.has(member.name)) return null;
      // Inspect a bounded set of reaching values; a later rebinding cannot change this call.
      const scopes = aliasReferenceScopes(aliasInit, member);
      const key = aliasBindingKey(aliasInit, member.name, scopes);
      const sources = storedValues(aliasInit, member.name, new Set([key, member.name]), null, scopes);
      if (sources.length === 1) return withinAliasWalkBudget(possibleMutator, unwrapRuntimeExpr(sources[0])) ?? null;
      if (writesPastCeiling(sources) || sources.every(value => !isMemberAccessNode(value) && value?.type !== 'Identifier')) return null;
      const entries = receiverEntries(member, scopes, censusPaths ??= new Map(), programNode);
      let selected;
      let other = false;
      for (const { value } of entries) {
        const candidate = value?.type && builtinCallee(value);
        if (!isBuiltinMutator(candidate)) other = true;
        else if (selected && (selected.namespace !== candidate.namespace || selected.method !== candidate.method)) return null;
        else selected = candidate;
      }
      return selected ? other ? { ...selected, possible: true } : selected : null;
    }
    // The previous pure pass can guard an extracted method by its constructor's identity.
    if (member?.type === 'ConditionalExpression' && member.test.operator === '===' && isMemberAccessNode(member.alternate)) {
      const imported = mutatorPairFromEntry(pureEntryOf(member.consequent));
      return imported && imported.method === staticMemberKeyName(member.alternate) ? { ...imported, possible: true } : null;
    }
    if (!isMemberAccessNode(member)) return null;
    const method = staticMemberKeyName(member);
    const owner = peelCalleeValue(member.object);
    if (method === null || owner?.type !== 'Identifier' || !aliasInit.has(owner.name)) return null;
    // A literal can store the mutator under any name.
    const held = heldOwner(owner, sharedCallableScope());
    if (held.owner?.type === 'ObjectExpression') {
      const value = peelCalleeValue(objectLiteralSlotMember(held.owner, method, null, literalSlotMembers)?.value);
      const mutator = (isMemberAccessNode(value) || value?.type === 'Identifier') && builtinCallee(value);
      if (!isBuiltinMutator(mutator)) return null;
      if (held.links.some(([name, binding]) => scopedPropertyWrites(name, binding))
        && initialMemberMayBeRead(member) === false) return null;
      return { ...mutator, possible: true };
    }
    if (callablePropertyWrites.has(owner.name)
      || method !== 'apply' && !REFLECT_MUTATORS.has(method) && !OBJECT_MUTATORS.has(method)) return null;
    const scopes = aliasReferenceScopes(aliasInit, owner);
    const binding = aliasBindingKey(aliasInit, owner.name, scopes);
    let owners = mutatorOwners?.get(binding);
    if (!owners) {
      owners = new Set();
      if (!scopes || !closedParameterHosts.has(declarations.resolve(owner.name, scopes))) owners.add(null);
      for (const { value } of aliasEntriesInScope(aliasInit, owner.name, scopes)) {
        for (const source of value?.type ? flattenBranchingValueNodes([value]) : [value]) {
          const candidate = source?.type && builtinCallee(source);
          owners.add(candidate && candidate.method === null ? candidate.namespace : source?.type && entryToGlobalHint(pureEntryOf(source)));
        }
      }
      (mutatorOwners ??= new Map()).set(binding, owners);
    }
    for (const namespace of owners) {
      const candidate = { namespace, method, possible: owners.size > 1 };
      if (isBuiltinMutator(candidate) || namespace === 'Reflect' && method === 'apply') return candidate;
    }
    return null;
  }

  function recordBoundCallee(node, pairing, bind, callableScope) {
    const bound = calleeFunctionOf(unwrapRuntimeExpr(bind.callee), localCallables, callableScope);
    if (bound) boundCalls.set(node, { callee: bound, pairing: bind });
    else if (bind.thisArg && !invokerIsMutated('Function.prototype') && !callablePropertyWrites.has(bind.callee?.name)) {
      const method = mutatorPairFromEntry(pureEntryOf(bind.callee));
      if (method && staticMethodUsesReceiver(method.namespace, method.method) === false) {
        // Arguments after the ignored receiver still reach the imported static.
        pairing.ignoredBoundReceiver = bind.thisArg;
      }
    }
  }

  function noteInvokerWrites(node) {
    const invoked = peelCalleeValue(node.callee);
    if (isMemberAccessNode(invoked) && ['call', 'apply'].includes(memberKeyName(invoked))) {
      const selected = memberCallees.get(nodePositionKey(invoked) ?? invoked);
      if (selected) for (const { method, offset, apply } of Array.isArray(selected) ? selected : [{ method: selected, offset: 0 }]) {
        if (!RECORDED_MUTATION_ROOTS.get(programNode)?.scopesWithStores.has(method)) continue;
        for (const [index, param] of dropLeadingThisParam(method.params).entries()) {
          const actual = apply ? !apply.argsUnknown && resolveCallArgument(apply.args, index)
            : resolveCallArgument(node.arguments, index + offset);
          noteStaticArgument(param, staticArgumentOwner(actual, true), true);
        }
      }
    }
  }

  // the callee each analyzable call stands on, resolved from the pairing canon's view of it: the
  // function this file spells, the known builtin it names, or nothing
  function resolveCallees(callableScope) {
    const resolvedCallees = new WeakMap();
    let labelBreaks, argumentRoots;
    function noteStaticArguments(fn, args, call, closed) {
      const roots = RECORDED_MUTATION_ROOTS.get(programNode);
      const writer = roots?.scopesWithStores.has(fn);
      // Open functions can receive a realm at a visible call. Record the supplied
      // parameter, since explicit mutator stores are collected after this pass.
      if (!closed && writer) {
        roots.uncountedWrite ||= args.some(arg => possibleStoreOwner(programNode, aliasInit, arg, argumentRoots ??= new Map()));
        for (const [index, param] of dropLeadingThisParam(fn.params).entries()) {
          const arg = resolveCallArgument(args, index);
          if (isDestructurePattern(patternSlotTarget(param))) {
            // A fresh data literal cannot pass a global or a constructor. A spread
            // array or a construction can, even when the argument itself is fresh.
            if (arg && wrapperLiteralEscapes(arg, true).every(value => INERT_VALUE_TYPES.has(value.type)
              && value.type !== 'NewExpression' && value.type !== 'ArrayExpression'
              || isBareUndefinedIdentifier(value) && !declarations.resolve(value.name, referenceScopes.get(value) ?? [])
              || value.type === 'ClassExpression' && !value.decorators?.length && !value.superClass && !value.body.body.length)
              && !patternHasAnyDefault(param)) continue;
            roots.uncountedWrite = true;
          } else if (!arg || possibleStoreOwner(programNode, aliasInit, arg, argumentRoots ??= new Map()) !== 'realm') continue;
          (roots.openRealmParameters ??= new WeakSet()).add(param);
        }
      }
      if (optedOutNodes?.has(call)) return;
      if (!closed && (!writer || fn.type !== 'FunctionDeclaration' && call.callee?.type !== 'Super')) return;
      let guarded;
      for (const [index, param] of dropLeadingThisParam(fn.params).entries()) {
        const argument = resolveCallArgument(args, index);
        const realm = closed && parameterRealmName(argument);
        if (realm) noteStaticArgument(param, realm);
        const direct = closed && staticArgumentOwner(argument);
        const possible = writer && staticArgumentOwner(argument, true);
        // Only a call passing a static owner can use its enclosing guards.
        if (!direct && !possible) continue;
        if (!closed && guarded === undefined) {
          if (literalGuardSkips(callableScope.sourcePath(call))) return;
          guarded = true;
        } else if (writer && guarded === undefined) {
          const scope = referenceScopes.get(call)?.findLast(frame => isVarScopeBoundary(frame.type)) ?? programNode;
          guarded = !!collectVarGuardsToDeclarator(scope, call, labelBreaks ??= new WeakMap())?.length;
        }
        noteStaticArgument(param, guarded ? possible : direct, guarded);
      }
    }
    for (const node of callNodes) {
      let pairing = invocationOf(node);
      if (unresolvedInvocations?.has(node)) {
        let matched;
        const applied = invocationOf(node, member => {
          const builtin = builtinCallee(member) || possibleMutator(member);
          if (builtin?.namespace !== 'Reflect' || builtin.method !== 'apply' || invokerIsMutated('Reflect')) return false;
          if (!matched?.possible) matched = builtin;
          return true;
        });
        if (!matched && applied.resolvedMutator) pairing = rememberPairing(node, applied);
        if (matched && !applied.argsUnknown) {
          if (!matched.possible) pairing = rememberPairing(node, applied);
          const mutator = applied.resolvedMutator || builtinCallee(applied.callee) || possibleMutator(applied.callee);
          if (isBuiltinMutator(mutator)) {
            pairing.resolvedMutator = matched.possible || mutator.possible
              ? { ...mutator, possible: true, args: mutator.args ?? applied.args } : mutator;
          }
        }
      }
      if (pairing.thisArg) recordInvokedReceiver(node, pairing, callableScope);
      // ... and a STORED bind of a function this file spells is a call of it deferred to wherever the
      // bound function runs (`boundInvocation`)
      const bind = boundInvocation(node, null, ownInvoker);
      if (hasDisabledConstructor) {
        const borrow = bind && !callablePropertyWrites.has('Function') ? bind : pairing;
        if (borrow.thisArg && borrow.thisArg.type !== 'SpreadElement') (borrowedCalls ??= new Map()).set(node, borrow);
      }
      if (bind) recordBoundCallee(node, pairing, bind, callableScope);
      const spelled = peelCalleeValue(pairing.callee);
      if (!pairing.argsUnknown) noteInvokerWrites(node);
      // A method handed the enum as its receiver can replace an own slot or install an accessor.
      if (enumBlocks.size && node.type !== 'NewExpression' && isMemberAccessNode(spelled)) {
        const receiver = unwrapRuntimeExpr(spelled.object);
        if (isMemberAccessNode(receiver) || receiver?.type === 'Identifier' && enumBlocks.has(receiver.name)) {
          (invokedEnums ??= new Set()).add(receiver);
          if (receiver.type === 'Identifier') invokedEnums.add(receiver.name);
        }
      }
      const analyzable = spelled?.type === 'Identifier' || FUNCTION_LIKE_NODE_TYPES.has(spelled?.type)
        || CLASS_NODE_TYPES.has(spelled?.type) || isMemberAccessNode(spelled) || spelled?.type === 'Super';
      if (!analyzable) continue;
      const stands = calleeFunctionOf(spelled, localCallables, callableScope);
      resolvedCallees.set(node, stands);
      if (!stands) {
        const builtin = builtinCallee(spelled);
        if (!builtin && !pairing.argsUnknown && !pairing.resolvedMutator
          && (pairing.args.length > 1 || pairing.args[0]?.type === 'SpreadElement')) {
          const candidate = possibleMutator(spelled);
          if (isBuiltinMutator(candidate)) pairing.resolvedMutator = candidate;
        }
        if (builtin) {
          // Presence still identifies a builtin when a spread hides its arguments.
          builtinCallees.set(node, pairing.argsUnknown ? null : { ...builtin, args: pairing.args });
          if (isBuiltinMutator(builtin) && (pairing.callee !== peelToBareExpr(node.callee)
            || pairing.args.some(arg => arg?.type === 'SpreadElement') && pureEntryOf(spelled))) {
            pairing.resolvedMutator = pairing.argsUnknown ? indexedApplyMutator(builtin, pairing) : builtin;
          }
          if (builtin.namespace === 'Reflect' && builtin.method === 'set'
            || builtin.namespace === 'Object' && builtin.method === 'assign') {
            setterStoreHosts.add(referenceScopes.get(node)?.findLast(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type)));
          }
        }
      }
      if (stands && closedParameterHosts.has(stands)) {
        let sites = callableScope.parameterCallSites.get(stands);
        if (!sites) callableScope.parameterCallSites.set(stands, sites = []);
        sites.push({ pairing, call: node });
      }
      if (stands && !pairing.argsUnknown) {
        // A visible call supplies candidates. Even a closed method may forward the
        // argument as well as reading a named static. Only a complete read proof binds it.
        noteStaticArguments(stands, pairing.args, node, closedParameterHosts.has(stands) || callableScope.classStaticChains.has(stands));
      }
      // calleeFunctionOf also proves fixed object methods with no this-dependent behavior.
      // Their return values pass through the same call graph as identifier-bound functions.
      if (stands && spelled?.type !== 'Super') callCallees.set(node, stands);
    }
    return resolvedCallees;
  }
  // A closed retained forwarder can write only to inert own setters at every call.
  // Such values are evaluated but never stored or exposed; discard their write edges,
  // using the same ordered summary as definite replacement and the same caller census.
  function discardIgnoredSetterWrites(callableScope) {
    const roots = RECORDED_MUTATION_ROOTS.get(programNode);
    if (!roots || roots.open
      || ['Object', 'Reflect', 'Function'].some(name => roots.names.has(name) || roots.globalSlots.has(name))) return;
    let discarded = false;
    for (const host of setterStoreHosts) {
      if (!closedParameterHosts.has(host)) continue;
      const sites = callableScope.parameterCallSites.get(host);
      if (!sites?.length) continue;
      const summary = returnedWriteSummary(host);
      if (!summary || summary.writes.some(write => write.namespace && !write.setsValue)) continue;
      const ignored = sites.every(({ pairing }) => {
        if (pairing.argsUnknown) return false;
        const source = peelReceiverSequenceTail(pairing.args[summary.index]);
        if (source?.type !== 'ObjectExpression' || source.properties.some(prop => prop.type === 'SpreadElement'
          || foldedPropertyKeyName(prop) === null)) return false;
        return summary.writes.every(write => {
          const member = objectLiteralSlotMember(source, write.key, 'set', literalSlotMembers);
          const setter = member?.value ?? member;
          return member?.kind === 'set' && setter.params.every(param => param.type === 'Identifier')
            && setter.body?.body?.length === 0 && paramDropsTheValue(setter, 0, referencesArguments(setter));
        });
      });
      if (!ignored) continue;
      for (const write of summary.writes) ignoredWriteValues.add(write.value);
      discarded = true;
    }
    if (!discarded) return;
    for (let index = slotWrites.length - 1; index >= 0; index--) {
      if (ignoredWriteValues.has(slotWrites[index].value)) slotWrites.splice(index, 1);
    }
    for (const paths of written.values()) for (const [key, values] of paths) {
      paths.set(key, values.filter(value => !ignoredWriteValues.has(value)));
    }
  }

  // what one call stands on, decided once the callees are resolved: the pairing of its arguments, the
  // function or builtin it invokes, and whether the pairing is decided at all
  const callDispositions = new Map();
  function callDisposition(node, resolvedCallees) {
    let disposition = callDispositions.get(node);
    if (disposition) return disposition;
    // a STORED bind runs its target wherever the bound function is later called, with the receiver
    // and arguments it fixed: they reach the target as a call's do, and what it returns reaches no
    // reader this census follows. a bind an enclosing invoker runs on the spot is that invoker's
    // call, whose pairing carries the bind's own receiver node
    let deferred = boundCalls.get(node);
    if (deferred && (resolvedCallees.get(node) || !deferred.pairing.thisArg || invokedReceivers.has(deferred.pairing.thisArg))) {
      deferred = null;
    }
    const pairing = deferred?.pairing ?? invocationOf(node);
    // a list the canon cannot decide - a spread array, a spread in the receiver slot - pairs no
    // position with a parameter, so every raw argument is handed out as the source spells it
    // Presence records an analyzable invocation even when no local body was found.
    callDispositions.set(node, disposition = {
      deferred,
      pairing,
      callee: deferred ? deferred.callee : resolvedCallees.get(node),
      builtin: !deferred && builtinCallees.has(node),
      decided: (deferred || resolvedCallees.has(node)) && !pairing.argsUnknown,
    });
    return disposition;
  }

  // An element can alias a named object. File its writes against the objects actually
  // present in a literal array or passed to a generator that yields its parameter.
  function fileIterationWrites(callees, receiverWrites) {
    if (!iterationWrites) return;
    for (const { head, entry } of iterationWrites) {
      const binding = aliasBindingKey(aliasInit, head.name, aliasReferenceScopes(aliasInit, head));
      const writes = receiverWrites.get(binding);
      if (!writes) continue;
      const source = unwrapRuntimeExpr(entry.opaqueSource);
      let elements;
      if (source.type === 'Identifier') {
        if (receiverWrites.has(aliasBindingKey(aliasInit, source.name, aliasReferenceScopes(aliasInit, source)))
          || written.has('Array') || readsThrough.has(source.name)
          || bareReadRefs.get(source.name)?.some(ref => ref !== source)) continue;
        const values = readValues(aliasInit, source, new Set());
        if (values.length === 1) elements = arrayLiteralIterableElements(values[0]);
      } else if (isCallShape(source)) {
        const callee = callees.get(source);
        const body = callee?.generator && callee.body?.body;
        const yielded = body?.length === 1 && body[0].expression;
        if (yielded?.type === 'YieldExpression' && !yielded.delegate && yielded.argument?.type === 'Identifier') {
          const index = dropLeadingThisParam(callee.params).findIndex(param => param.name === yielded.argument.name);
          const arg = index !== -1 && resolveCallArgument(censusCallPairing(source).args, index);
          if (arg) elements = [arg];
        }
      }
      if (!elements?.length || elements.some(element => element?.type !== 'Identifier')) continue;
      entry.iterated = elements.some(element => bareReadRefs.get(element.name)?.some(ref => ref !== element
        && !nestedPatternSources?.has(ref)) || exportedCallableNames.has(element.name));
      for (const element of elements) {
        const receiver = aliasBindingKey(aliasInit, element.name, aliasReferenceScopes(aliasInit, element));
        const seen = census.iterationSlots ??= new Map();
        let slots = seen.get(receiver);
        if (!slots) seen.set(receiver, slots = new Map());
        for (const [key, values] of writes) {
          const previous = slots.get(key);
          if (previous) previous.push(...values);
          else slots.set(key, values.slice());
        }
      }
    }
  }

  // For a closed forwarder the presence of Reflect.set's receiver is known at
  // each actual call. An explicit undefined is a fourth argument; an empty rest is not.
  function recordRestSetCall(node, store) {
    const [target, key, value, spread] = store.args;
    if (store.args.length !== 4 || target?.type !== 'Identifier' || !performsNothing(key)
      || !performsNothing(value) && !FN_NODE_TYPES.has(value?.type)) return;
    let rest = unwrapRuntimeExpr(spread.argument);
    if (rest?.type === 'ArrayExpression' && rest.elements.length === 1 && rest.elements[0]?.type === 'SpreadElement') {
      rest = unwrapRuntimeExpr(rest.elements[0].argument);
    }
    const fn = referenceScopes.get(node)?.findLast(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type));
    const body = fn?.body;
    if (!body || fn.generator || rest?.type !== 'Identifier' || body !== node
      && (body.body?.length !== 1 || (body.body[0].expression ?? body.body[0].argument) !== node)) return;
    const params = dropLeadingThisParam(fn.params);
    const tail = params.at(-1);
    const index = params.findIndex(param => param.type === 'Identifier' && param.name === target.name);
    if (index === -1 || params.slice(0, -1).some(param => param.type !== 'Identifier')
      || tail?.type !== 'RestElement' || tail.argument.name !== rest.name
      || !ordinaryArrayIteration(programNode, false)) return;
    const scope = sharedCallableScope();
    const sites = scope.parameterCallSites.get(fn) ?? [];
    let complete = closedParameterHosts.has(fn);
    if (!sites.length && fn.id) {
      complete = readsAreLocal(fn.id.name, scope.sourcePath(fn));
      const reads = bareReadRefs.get(fn.id.name);
      if (reads) for (const reference of reads) {
        const call = scope.sourcePath(reference)?.parentPath?.node;
        if (callCallees.get(call) === fn) sites.push({ call, pairing: censusCallPairing(call) });
        else complete = false;
      }
    }
    for (const { pairing, call } of sites) {
      const actual = !pairing.argsUnknown && positionalElements(pairing.args, invokerIsMutated);
      if (!actual?.[index]) {
        complete = false;
        continue;
      }
      const args = [actual[index], key, value, ...actual.slice(params.length - 1, params.length)];
      pairing.resolvedMutator = { namespace: store.namespace, method: store.method, args, possible: true };
      rememberPairing(call, pairing);
    }
    if (complete && sites.length) censusCallPairing(node).resolvedMutator = { ...store, args: [] };
  }

  // Keep the store site with its value. A call before the install, or after a replacement
  // on the same plain object, cannot invoke that value.
  let setSlots;
  let setSlotIdOfValue;
  let setSlotLiteralOfValue;
  let soleChainedOwners;
  function closedSetTargetLiteral(target) {
    if (hasWithStatement || bareReadRefs.has('eval')) return null;
    if (target?.type !== 'Identifier') {
      return target?.type === 'ObjectExpression' || target?.type === 'ArrayExpression' ? target : null;
    }
    const rootScopes = referenceScopes.get(target);
    if (!rootScopes) return null;
    const rootOwners = outerEvaluatedOwners.get(target);
    const rootTop = rootScopes.at(-1);
    let rootTag = 0;
    if (rootOwners) {
      if (definitionTimeOwners.get(target)?.has(rootTop)) rootTag = 3;
      else if (rootOwners.has(rootTop)) rootTag = 2;
      else rootTag = 1;
    }
    const rootKey = `${ target.name }\0${ rootTag }`;
    let byName = closedTargetCache?.get(rootScopes);
    if (byName?.has(rootKey)) return byName.get(rootKey);
    const cache = paramNamesCache ??= new WeakMap();
    let current = target;
    let literal = null;
    for (let hops = 0; current?.type === 'Identifier' && hops < ALIAS_CHAIN_DEPTH; hops++) {
      const scopes = referenceScopes.get(current);
      const raw = scopes && declarations.resolve(current.name, scopes);
      const resolved = resolveBindingOutsideBody(current.name, current, scopes);
      if (resolved === undefined || resolved !== raw
        || current.name === 'arguments'
        || unaccountableDeclarations.resolve(current.name, scopes) === resolved
        || ownerParamNames(resolved, cache)?.has(current.name)
        || resolved?.type === 'FunctionExpression' && resolved.id?.name === current.name
        || programTopLevelIsRealm(programNode) && (!resolved || resolved === programNode)) {
        current = null;
        break;
      }
      const heldValues = aliasEntriesInScope(aliasInit, current.name, scopes, resolved);
      if (heldValues.length !== 1) {
        current = null;
        break;
      }
      const [entry] = heldValues;
      const singleWrite = entry.target
        ? entry.at === null && entry.keyAlias && uninitializedDeclarations.get(resolved)?.has(current.name)
          && !isReassignedCallable(current.name, resolved, entry.target)
        : entry.at === resolved && !isReassignedCallable(current.name, resolved);
      if (!singleWrite) {
        current = null;
        break;
      }
      current = unwrapRuntimeExpr(entry.value);
    }
    if (current?.type === 'ObjectExpression' || current?.type === 'ArrayExpression') literal = current;
    if (!byName) (closedTargetCache ??= new WeakMap()).set(rootScopes, byName = new Map());
    byName.set(rootKey, literal);
    return literal;
  }
  function hasOtherChainedTarget(literal, target) {
    const targets = chainedLiteralTargets.get(literal);
    if (!targets?.size) return false;
    soleChainedOwners ??= new WeakMap();
    let sole = soleChainedOwners.get(literal);
    if (sole === undefined) {
      for (const entry of targets.values()) {
        const binding = resolveChainedTargetBinding(entry);
        if (binding === undefined) {
          sole = null;
          break;
        }
        if (!sole) sole = { name: entry.node.name, binding };
        else if (sole.name !== entry.node.name || sole.binding !== binding) {
          sole = null;
          break;
        }
      }
      soleChainedOwners.set(literal, sole ?? null);
    }
    if (!sole) return true;
    return sole.name !== target.name || sole.binding !== declarations.resolve(target.name, referenceScopes.get(target) ?? []);
  }
  function setSlotKey(target, key) {
    const scopes = referenceScopes.get(target);
    if (!scopes) return containerSlotKey(target.name, [key]);
    const owner = resolveBindingOutsideBody(target.name, target, scopes);
    return containerSlotKey(`${ target.name }\0${ scopeId(ALIAS_SCOPE_FACTS.get(aliasInit).scopeIds, owner) }`, [key]);
  }
  function reachingSetValue(member, key, record, installs) {
    const scope = sharedCallableScope();
    const path = scope.sourcePath(member);
    if (!path) return false;
    const store = record.site;
    let { possible } = record;
    if (noReassignmentReachesUsage({
      reassignmentNodes: [store],
      usagePath: path,
      bindingScopeNode: programNode,
    })) return false;
    if (writesPastCeiling(installs)) return 'possible';
    const target = unwrapRuntimeExpr(member.object);
    const held = heldOwner(target, scope);
    const literal = held.owner;
    if (literal?.type !== 'ObjectExpression' || literalHasUnnameableSlot(literal)) return 'possible';
    const slot = objectLiteralSlotMember(literal, key);
    if (slot?.kind === 'get' || slot?.kind === 'set') return 'possible';
    const targetBinding = resolveBindingOutsideBody(target.name, target, referenceScopes.get(target));
    // An unbound target, parameter/catch/fn-id shadow, plain alias, chained co-owner, or reassigned callable prevents a definite install.
    if (!possible && (targetBinding === undefined || held.links.length > 1 || hasOtherChainedTarget(literal, target)
      || targetBinding?.type === 'CatchClause'
      || ownerParamNames(targetBinding, paramNamesCache ??= new WeakMap())?.has(target.name)
      || targetBinding?.type === 'FunctionExpression' && targetBinding.id?.name === target.name
      || !record.ctor && record.value?.type === 'Identifier'
        && !FUNCTION_LIKE_NODE_TYPES.has(canonicalMethodValue(record.value)?.type))) possible = true;
    const other = bareReadRefs.get(target.name)?.filter(ref => ref !== record.target && installs.every(entry => entry.target !== ref));
    if (other?.length) {
      // A closed local call can unconditionally replace the data slot on this same object.
      const [ref] = other;
      const call = scope.sourcePath(ref)?.parentPath?.node;
      const fn = other.length === 1 && targetBinding !== undefined
        && resolveBindingOutsideBody(target.name, ref, referenceScopes.get(ref)) === targetBinding
        && isCallShape(call) && calleeFunctionOf(call.callee, localCallables, scope);
      if (fn && provablyPrecedes(store, call) && reassignmentDominatesUsage({ reassignmentNodes: [call], usagePath: path })) {
        const argIndex = call.arguments.indexOf(ref);
        const writes = argIndex !== -1 && call.arguments.slice(0, argIndex).every(arg => arg.type !== 'SpreadElement')
          ? parameterMemberUses(fn, argIndex, referencesArguments(fn), false, true)?.writes : null;
        if (writes?.findLast(write => write.key === key)?.value.type === 'ObjectExpression') return false;
      }
      return 'possible';
    }
    const owner = findNearestVarScopeOwner(scope.sourcePath(store))?.node;
    function overwrites(site, conditional = false) {
      if (conditional && possible || site === store || !provablyPrecedes(store, site)) return false;
      const siteOwner = findNearestVarScopeOwner(scope.sourcePath(site))?.node;
      if (!conditional && siteOwner === owner && reassignmentDominatesUsage({ reassignmentNodes: [site], usagePath: path })) return true;
      if (!possible && !noReassignmentReachesUsage({
        reassignmentNodes: [site],
        usagePath: path,
        bindingScopeNode: programNode,
      })) possible = true;
      return false;
    }
    if (installs.some(entry => overwrites(entry.site, entry.possible))
      || targetBinding !== undefined && scopedPropertyWrites(target.name, targetBinding)
        ?.some(write => write.site.operator === '=' && unwrapRuntimeExpr(write.target.object)?.name === target.name
          && memberKeyName(write.target) === key && overwrites(write.site))) return false;
    const completed = !possible && completedInstallTry(scope.sourcePath(store));
    return !possible && reassignmentDominatesUsage({
      reassignmentNodes: completed ? [store, completed] : [store],
      usagePath: path,
      climb: true,
    }) || 'possible';
  }

  let uniqueWrittenValues;
  let coOwnerSlotCache;
  let constantCallableCache;
  let canonicalMethodCache;
  function constantCallableTarget(name, owner) {
    constantCallableCache ??= new Map();
    let byOwner = constantCallableCache.get(name);
    if (!byOwner) constantCallableCache.set(name, byOwner = new Map());
    if (byOwner.has(owner)) return byOwner.get(owner);
    let target = null;
    if (!hasWithStatement && !bareReadRefs.has('eval') && !isReassignedCallable(name, owner)) {
      const entries = localCallables.get(name);
      const binding = entries && localCallableOwners(name, entries, declarations).bindings.get(owner);
      if (binding?.entries.length === 1) {
        const next = peelCalleeValue(binding.entries[0].value);
        if (FUNCTION_LIKE_NODE_TYPES.has(next?.type) || next?.type === 'Identifier') target = next;
      }
    }
    byOwner.set(owner, target);
    return target;
  }
  function canonicalMethodValue(value) {
    if (value?.type !== 'Identifier') return value;
    canonicalMethodCache ??= new WeakMap();
    if (canonicalMethodCache.has(value)) return canonicalMethodCache.get(value);
    let cur = value;
    let trail;
    let resolved = null;
    while (cur?.type === 'Identifier') {
      if (canonicalMethodCache.has(cur)) {
        const cached = canonicalMethodCache.get(cur);
        resolved = FUNCTION_LIKE_NODE_TYPES.has(cached?.type) ? cached : null;
        break;
      }
      const owner = declarations.resolve(cur.name, referenceScopes.get(cur) ?? []);
      if (owner === undefined) break;
      const next = constantCallableTarget(cur.name, owner);
      if (!next) break;
      if (FUNCTION_LIKE_NODE_TYPES.has(next.type)) {
        resolved = next;
        break;
      }
      trail ??= new Set();
      if (trail.has(cur)) break;
      trail.add(cur);
      cur = next;
    }
    const answer = resolved ?? value;
    canonicalMethodCache.set(value, answer);
    if (trail) for (const node of trail) canonicalMethodCache.set(node, resolved ?? node);
    return answer;
  }
  function dedupeMethodCandidates(raw, checkedSlots, untrackedValues) {
    if (raw.length < 2) return raw;
    const deduped = [];
    const seenUntracked = new Set();
    const seenTracked = new Set();
    for (const value of raw) {
      const slotId = untrackedValues?.has(value) ? null : setSlotIdOfValue?.get(value) ?? null;
      const seen = slotId && checkedSlots?.has(slotId) ? seenTracked : seenUntracked;
      const key = canonicalMethodValue(value);
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(value);
    }
    return deduped;
  }
  function mergeOpenSlotValue(byKey, value, slotId) {
    const key = canonicalMethodValue(value);
    const existing = byKey.get(key);
    if (!existing) byKey.set(key, { value, slotId });
    else if (existing.slotId !== slotId) existing.slotId = null;
  }
  function indexSlotValues(raw) {
    uniqueWrittenValues ??= new WeakMap();
    let indexed = uniqueWrittenValues.get(raw);
    if (indexed) return indexed;
    const openByKey = new Map();
    const byLiteral = new Map();
    const seenBySlot = new Map();
    for (const value of raw) {
      const slotId = setSlotIdOfValue?.get(value) ?? null;
      const literal = slotId ? setSlotLiteralOfValue?.get(value) ?? null : null;
      if (!literal) {
        mergeOpenSlotValue(openByKey, value, slotId);
        continue;
      }
      const key = canonicalMethodValue(value);
      let seen = seenBySlot.get(slotId);
      if (!seen) seenBySlot.set(slotId, seen = new Set());
      if (seen.has(key)) continue;
      seen.add(key);
      pushMultimap(byLiteral, literal, value);
    }
    indexed = { open: openByKey.values().toArray(), byLiteral };
    uniqueWrittenValues.set(raw, indexed);
    return indexed;
  }
  function appendSlotValues(raw, literal, methods, untrackedValues) {
    if (!raw.length) return untrackedValues;
    const indexed = indexSlotValues(raw);
    if (literal) {
      const own = indexed.byLiteral.get(literal);
      if (own) methods.push(...own);
    } else if (!indexed.all) {
      const byKey = new Map();
      for (const values of indexed.byLiteral.values()) {
        for (const value of values) mergeOpenSlotValue(byKey, value, setSlotIdOfValue?.get(value) ?? null);
      }
      for (const { value, slotId } of indexed.open) mergeOpenSlotValue(byKey, value, slotId);
      indexed.all = byKey.values().toArray();
    }
    for (const { value, slotId } of literal ? indexed.open : indexed.all) {
      methods.push(value);
      if (!slotId) (untrackedValues ??= new Set()).add(value);
    }
    return untrackedValues;
  }
  function groupInstallsByValue(bucket) {
    setSlotValueGroups ??= new WeakMap();
    let grouped = setSlotValueGroups.get(bucket);
    if (!grouped) setSlotValueGroups.set(bucket, grouped = Map.groupBy(bucket, entry => canonicalMethodValue(entry.value)));
    return grouped;
  }
  function collectMethodSlotCandidates(held, owner, key, fixed, methods) {
    const chainedTargets = chainedLiteralTargets.get(held.owner);
    const ownSlotId = setSlots ? setSlotKey(owner, key) : null;
    const ownInstalls = ownSlotId ? setSlots.get(ownSlotId) ?? null : null;
    let checkedSlots = ownInstalls?.length ? new Set([ownSlotId]) : null;
    let coOwnerBuckets = null;
    function addCoOwnerSlot(slotId, bucket) {
      if (!bucket?.length || slotId === ownSlotId || checkedSlots?.has(slotId)) return;
      (checkedSlots ??= new Set()).add(slotId);
      (coOwnerBuckets ??= []).push(bucket);
    }
    if (setSlots && held.links.length > 1) {
      const { scopeIds } = ALIAS_SCOPE_FACTS.get(aliasInit);
      for (const [name, binding] of held.links) {
        const slotId = containerSlotKey(`${ name }\0${ scopeId(scopeIds, binding) }`, [key]);
        addCoOwnerSlot(slotId, setSlots.get(slotId));
      }
    }
    if (setSlots && chainedTargets) {
      coOwnerSlotCache ??= new WeakMap();
      let byKey = coOwnerSlotCache.get(held.owner);
      if (!byKey) coOwnerSlotCache.set(held.owner, byKey = new Map());
      let allBuckets = byKey.get(key);
      if (!allBuckets) {
        allBuckets = [];
        const seenKeys = new Set();
        for (const entry of chainedTargets.values()) {
          if (resolveChainedTargetBinding(entry) === undefined) continue;
          const slotId = setSlotKey(entry.node, key);
          if (seenKeys.has(slotId)) continue;
          seenKeys.add(slotId);
          const extra = setSlots.get(slotId);
          if (extra?.length) allBuckets.push({ slotId, bucket: extra });
        }
        byKey.set(key, allBuckets);
      }
      for (const { slotId, bucket } of allBuckets) addCoOwnerSlot(slotId, bucket);
    }
    let untrackedValues = null;
    if (!fixed) {
      const keyJson = JSON.stringify([key]);
      const receiverLiteral = closedSetTargetLiteral(owner);
      const seenNames = new Set();
      for (const [name] of held.links) if (!seenNames.has(name)) {
        seenNames.add(name);
        untrackedValues = appendSlotValues(writtenSlotValues(written, name, keyJson), receiverLiteral, methods, untrackedValues);
      }
      if (chainedTargets) for (const entry of chainedTargets.values()) {
        if (resolveChainedTargetBinding(entry) !== undefined && !seenNames.has(entry.node.name)) {
          seenNames.add(entry.node.name);
          const raw = writtenSlotValues(written, entry.node.name, keyJson);
          untrackedValues = appendSlotValues(raw, receiverLiteral, methods, untrackedValues);
        }
      }
    }
    return {
      ownInstalls,
      ownByValue: ownInstalls ? groupInstallsByValue(ownInstalls) : null,
      coOwnerBuckets,
      checkedSlots,
      untrackedValues,
      hasCoOwner: held.links.length > 1 || !!chainedTargets?.size && hasOtherChainedTarget(held.owner, owner),
    };
  }

  function methodValueReach(
    member,
    key,
    value,
    { ownInstalls, ownByValue, coOwnerBuckets, checkedSlots, untrackedValues, hasCoOwner },
    checkDefinite,
  ) {
    const slotId = untrackedValues?.has(value) ? null : setSlotIdOfValue?.get(value);
    if (!slotId || !checkedSlots?.has(slotId)) return { any: true, definite: false };
    const valueKey = canonicalMethodValue(value);
    const ownEntries = ownByValue?.get(valueKey);
    let extraGroups = null;
    if (coOwnerBuckets) for (const bucket of coOwnerBuckets) {
      const entries = groupInstallsByValue(bucket).get(valueKey);
      if (entries?.length) (extraGroups ??= []).push(entries);
    }
    if (!ownEntries?.length && !extraGroups) return { any: true, definite: false };
    const wantDefinite = checkDefinite && !hasCoOwner && !writesPastCeiling(ownInstalls);
    let any = false;
    if (ownEntries?.length) {
      if (!wantDefinite && writesPastCeiling(ownEntries)) return { any: true, definite: false };
      for (const entry of ownEntries) {
        if (any && !wantDefinite) break;
        if (any && entry.possible) continue;
        const status = reachingSetValue(member, key, entry, ownInstalls);
        if (status) any = true;
        if (status === true) return { any: true, definite: true };
      }
    }
    if (any || !extraGroups) return { any, definite: false };
    // Co-owner installs only contribute possible candidates; a later write on a rebound alias cannot kill them.
    const path = sharedCallableScope().sourcePath(member);
    if (!path) return { any: false, definite: false };
    for (const entries of extraGroups) {
      if (writesPastCeiling(entries)) return { any: true, definite: false };
      for (const entry of entries) {
        if (!noReassignmentReachesUsage({
          reassignmentNodes: [entry.site],
          usagePath: path,
          bindingScopeNode: programNode,
        })) return { any: true, definite: false };
      }
    }
    return { any: false, definite: false };
  }

  let setSlotCtorGroups;
  let fnParamSets;
  let hostSteps;
  let activationOwners;
  function groupCtorInstalls(installs) {
    setSlotCtorGroups ??= new WeakMap();
    let byCtor = setSlotCtorGroups.get(installs);
    if (byCtor) return byCtor;
    const grouped = new Map();
    for (const entry of installs) if (entry.ctor) pushMultimap(grouped, entry.ctor, entry);
    byCtor = [];
    for (const [ctor, entries] of grouped) {
      let earliestEntry = null;
      let maxEnd = -Infinity;
      if (writesPastCeiling(entries)) {
        [earliestEntry] = entries;
        for (const entry of entries) {
          const { site } = entry;
          if (typeof site?.start !== 'number' || typeof site?.end !== 'number' || site.start > site.end) {
            earliestEntry = null;
            break;
          }
          if (site.start < earliestEntry.site.start) earliestEntry = entry;
          if (site.end > maxEnd) maxEnd = site.end;
        }
      }
      byCtor.push({ ctor, entries, earliestEntry, maxEnd, collapsed: undefined, owner: undefined });
    }
    setSlotCtorGroups.set(installs, byCtor);
    return byCtor;
  }

  function storedConstructors(member, possible) {
    const source = unwrapRuntimeExpr(member.object);
    const key = memberKeyName(member);
    if (source?.type !== 'Identifier' || key === null) return [];
    const installs = setSlots.get(setSlotKey(source, key));
    if (!installs?.length) return [];
    const scope = sharedCallableScope();
    const names = [];
    const path = scope.sourcePath(member);
    for (const group of groupCtorInstalls(installs)) {
      const { ctor, entries, earliestEntry, maxEnd } = group;
      let checkedEarliest = false;
      if (path && writesPastCeiling(entries)) {
        if (earliestEntry) {
          const earliest = earliestEntry.site;
          if (provablyPrecedes(member, earliest)) {
            if (group.owner === undefined) {
              group.owner = sharedWriteOwner(entries.map(entry => entry.site), scope);
            }
            if (group.owner && noReassignmentReachesUsage({
              reassignmentNodes: [earliest],
              usagePath: path,
              bindingScopeNode: programNode,
              sameOwnerSpan: { owner: group.owner, earliest, maxEnd },
            })) continue;
          } else {
            // Parameter-default writes can follow body writes in census order; probe the earliest first.
            checkedEarliest = true;
            if (reachingSetValue(member, key, earliestEntry, installs) === 'possible') {
              names.push(ctor);
              possible.push(ctor);
              continue;
            }
          }
        } else if (typeof member.end === 'number') {
          if (group.collapsed === undefined) {
            group.collapsed = collapseListWriteSites(entries.map(entry => entry.site), scope)?.[0] ?? null;
          }
          if (group.collapsed && provablyPrecedes(member, group.collapsed) && noReassignmentReachesUsage({
            reassignmentNodes: [group.collapsed],
            usagePath: path,
            bindingScopeNode: programNode,
          })) continue;
        }
      }
      let any = false;
      let mayMiss = false;
      for (const entry of entries) {
        if (checkedEarliest && entry === earliestEntry) continue;
        const reaches = reachingSetValue(member, key, entry, installs);
        if (!reaches) continue;
        any = true;
        if (reaches === 'possible') {
          mayMiss = true;
          break;
        }
      }
      if (any) names.push(ctor);
      if (mayMiss) possible.push(ctor);
    }
    return names;
  }

  function storedValueArms(value) {
    return getFallbackBranchSlots(unwrapRuntimeExpr(value))
      ? flattenBranchingValueNodes([value]).filter(arm => !literalGuardSkips(sharedCallableScope().sourcePath(arm))) : [value];
  }

  // A constructor or writer can be installed into a local holder. Preserve the actual arguments
  // for both consumers of the slot-write graph, including arguments supplied by a visible iterator.
  let unchangedArgumentLists;
  let listWriteEvents;
  let callsByCallee;
  let calleesResolved = false;
  let setSlotValueGroups;
  function storedArgumentLists(call, args) {
    if (args.length !== 1 || args[0].type !== 'SpreadElement') return null;
    const source = peelToBareExpr(args[0].argument);
    const scope = sharedCallableScope();
    const held = source.type === 'Identifier' ? heldOwner(source, scope) : null;
    const literal = held ? held.owner : source;
    if (literal?.type !== 'ArrayExpression') {
      return source.type === 'Identifier' && ordinaryArrayIteration(programNode, false)
        ? parameterArgumentLists(source, scope) : null;
    }
    const path = scope.sourcePath(call);
    const iterator = args[0].arrayLike ? null : visibleIteratorOperands(source, literal, { programNode, path }, scope);
    const lists = iterator?.alternatives.slice() ?? [];
    let mutatedFallback = false;
    if (!iterator?.definite && (iterator || args[0].arrayLike || ordinaryArrayIteration(programNode, false))) {
      const statement = path?.parentPath;
      const ordinary = !held || unchangedIndices(literal, held.links.at(-1), scope) ? arrayLiteralIterableElements(literal)
        : statement && storedArraySlotAt(literal, source, undefined, statement, programNode, scope);
      if (ordinary) lists.push(ordinary);
      else if (held) {
        const candidates = mutatedArgumentLists(literal, held.links.at(-1), scope, call, path);
        if (candidates.length) {
          lists.push(...candidates);
          mutatedFallback = true;
        }
      }
    }
    const possible = mutatedFallback || lists.length > 1
      || !!iterator && !iterator.definite && (!iterator.complete || !!iterator.alternatives.length);
    return lists.length ? { lists, possible } : null;
  }

  function parameterArgumentLists(source, scope) {
    const scopes = referenceScopes.get(source) ?? [];
    const argEntries = aliasEntriesInScope(aliasInit, source.name, scopes)
      .filter(entry => entry?.value)
      .map(entry => ({ arg: entry.value, site: null }));
    if (!argEntries.length && calleesResolved) {
      const owner = declarations.resolve(source.name, scopes);
      const paramIndex = owner && FUNCTION_LIKE_NODE_TYPES.has(owner.type)
        ? dropLeadingThisParam(owner.params ?? []).findIndex(param => param?.type === 'Identifier' && param.name === source.name) : -1;
      if (paramIndex !== -1) {
        if (!callsByCallee) {
          callsByCallee = new WeakMap();
          for (const site of callNodes) {
            const callee = callCallees.get(site);
            if (!callee) continue;
            pushMultimap(callsByCallee, callee, site);
          }
        }
        const calls = callsByCallee.get(owner);
        if (calls) for (const site of calls) {
          const arg = site.arguments?.[paramIndex];
          if (arg && site.arguments.slice(0, paramIndex).every(item => item.type !== 'SpreadElement')) {
            argEntries.push({ arg, site });
          }
        }
      }
    }
    if (!argEntries.length) return null;
    const lists = [];
    const seenArrays = new WeakMap();
    for (const { arg, site } of argEntries) {
      const bare = unwrapRuntimeExpr(arg);
      const argHeld = bare?.type === 'Identifier' ? heldOwner(bare, scope) : null;
      const arr = argHeld ? argHeld.owner : bare;
      if (arr?.type !== 'ArrayExpression') continue;
      let sites = seenArrays.get(arr);
      if (!sites) seenArrays.set(arr, sites = new Set());
      if (sites.has(site)) continue;
      sites.add(site);
      const candidates = !argHeld || unchangedIndices(arr, argHeld.links.at(-1), scope)
        ? [arrayLiteralIterableElements(arr)].filter(Boolean)
        : mutatedArgumentLists(arr, argHeld.links.at(-1), scope, site, site && scope.sourcePath(site));
      lists.push(...candidates);
    }
    return lists.length ? { lists, possible: true } : null;
  }

  function expandListItems(rawItems, scope) {
    const items = [];
    for (const item of rawItems) {
      if (!item) continue;
      if (item.type !== 'SpreadElement') items.push(item);
      else {
        const inner = heldOwner(peelToBareExpr(item.argument), scope).owner;
        if (inner?.type === 'ArrayExpression') for (const el of inner.elements) if (el && el.type !== 'SpreadElement') items.push(el);
      }
    }
    return items;
  }

  function propagateHelperCallSites(nodes) {
    const queue = nodes.filter(entry => !entry.direct && (entry.open || entry.sites.size > 0) && entry.children.size > 0);
    const queued = new Set(queue);
    let budget = 4096;
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head];
      queued.delete(current);
      for (const child of current.children) {
        if (child.direct || child.open) continue;
        let changed = false;
        if (current.open || budget <= 0) {
          child.open = true;
          changed = true;
        } else for (const site of current.sites) {
          if (child.sites.has(site)) continue;
          child.sites.add(site);
          changed = true;
          if (--budget <= 0) {
            child.open = true;
            break;
          }
        }
        if (changed && child.children.size > 0 && !queued.has(child)) {
          queued.add(child);
          queue.push(child);
        }
      }
    }
  }

  function nearestHost(startPath) {
    const resolved = hostSteps ??= new WeakMap();
    const trail = [];
    let found = null;
    for (let cur = startPath; cur?.parentPath; cur = cur.parentPath) {
      const { node } = cur;
      if (resolved.has(node)) {
        found = resolved.get(node);
        break;
      }
      if (FUNCTION_LIKE_NODE_TYPES.has(node.type) || CLASS_NODE_TYPES.has(node.type)
        || node.type === 'StaticBlock' || node.type === 'TSModuleBlock' || node.type === 'Decorator') {
        found = null;
        break;
      }
      trail.push(node);
      const parent = cur.parentPath.node;
      let isHost = parent.type === 'Program' || parent.type === 'TSModuleBlock'
        || parent.type === 'BlockStatement' || parent.type === 'SequenceExpression';
      if (!isHost && FUNCTION_LIKE_NODE_TYPES.has(parent.type)) {
        if (node === parent.body) {
          isHost = true;
        } else if (parent.params?.length) {
          fnParamSets ??= new WeakMap();
          let params = fnParamSets.get(parent);
          if (!params) fnParamSets.set(parent, params = new Set(parent.params));
          isHost = params.has(node);
        }
      }
      if (isHost) {
        found = { hostPath: cur.parentPath, child: node };
        break;
      }
    }
    for (const node of trail) resolved.set(node, found);
    return found;
  }

  function sharedWriteOwner(sites, scope) {
    const owners = activationOwners ??= new WeakMap();
    let shared = null;
    const hostTrail = [];
    for (const site of sites) {
      hostTrail.length = 0;
      let root;
      for (let cur = scope.sourcePath(site); ;) {
        const step = nearestHost(cur);
        if (!step) {
          for (const host of hostTrail) owners.set(host, null);
          return null;
        }
        const host = step.hostPath.node;
        if (owners.has(host)) {
          root = owners.get(host);
          break;
        }
        if (host.type === 'Program' || host.type === 'TSModuleBlock' || FUNCTION_LIKE_NODE_TYPES.has(host.type)) {
          root = host;
          break;
        }
        hostTrail.push(host);
        cur = step.hostPath;
      }
      for (const host of hostTrail) owners.set(host, root);
      if (!root) return null;
      if (!shared) shared = root;
      else if (shared !== root) return null;
    }
    return shared;
  }

  // When helper call sites exceed the write ceiling and all execute synchronously inside a common
  // activation container, the earliest direct child there bounds them in one memoized pass.
  function collapseListWriteSites(sites, scope) {
    const common = [];
    const minChild = [];
    for (let cur = scope.sourcePath(sites[0]); ;) {
      const step = nearestHost(cur);
      if (!step) return null;
      const host = step.hostPath.node;
      common.push(host);
      minChild.push(typeof step.child.start === 'number' && typeof step.child.end === 'number' ? step.child : null);
      if (host.type === 'Program' || host.type === 'TSModuleBlock' || FUNCTION_LIKE_NODE_TYPES.has(host.type)) break;
      cur = step.hostPath;
    }
    common.reverse();
    minChild.reverse();
    const commonIndex = new Map();
    for (let i = 0; i < common.length; i++) commonIndex.set(common[i], i);
    const toCommon = new Map();
    const hostTrail = [];
    let depth = common.length - 1;
    for (let i = 1; i < sites.length; i++) {
      hostTrail.length = 0;
      let hit;
      for (let cur = scope.sourcePath(sites[i]); ;) {
        const step = nearestHost(cur);
        if (!step) return null;
        const host = step.hostPath.node;
        const idx = commonIndex.get(host);
        if (idx !== undefined) {
          hit = { idx, child: step.child };
          break;
        }
        if (toCommon.has(host)) {
          hit = toCommon.get(host);
          break;
        }
        if (host.type === 'Program' || host.type === 'TSModuleBlock' || FUNCTION_LIKE_NODE_TYPES.has(host.type)) return null;
        hostTrail.push(host);
        cur = step.hostPath;
      }
      for (const host of hostTrail) toCommon.set(host, hit);
      if (hit.idx <= depth) {
        depth = hit.idx;
        const curMin = minChild[depth];
        if (curMin) {
          const { child } = hit;
          if (typeof child.start !== 'number' || typeof child.end !== 'number') minChild[depth] = null;
          else if (child.start < curMin.start) minChild[depth] = child;
        }
      }
    }
    const first = minChild[depth];
    return first ? [first] : null;
  }

  function earliestSiteStart(sites) {
    let earliest = Infinity;
    if (sites) for (const site of sites) {
      const pos = site.start ?? -Infinity;
      if (pos < earliest) earliest = pos;
    }
    return earliest;
  }

  function flattenListWriteEvents(array, pending, scope) {
    const events = [];
    const initial = expandListItems(array.elements, scope);
    if (initial.length) events.push({ sites: null, earliest: -Infinity, rawEarliest: -Infinity, pastCeiling: false, items: initial });
    for (const binding of pending) {
      if (!binding.writes.length) continue;
      if (binding.direct) {
        for (const { host, items } of binding.writes) {
          const pos = host.start ?? -Infinity;
          events.push({ sites: [host], earliest: pos, rawEarliest: pos, pastCeiling: false, items });
        }
        continue;
      }
      const rawSites = !binding.open && binding.sites.size ? [...binding.sites] : null;
      const rawEarliest = earliestSiteStart(rawSites);
      const pastCeiling = !!rawSites && writesPastCeiling(rawSites);
      const sites = pastCeiling ? collapseListWriteSites(rawSites, scope) ?? rawSites : rawSites;
      const earliest = sites === rawSites ? rawEarliest : earliestSiteStart(sites);
      for (const { items } of binding.writes) events.push({ sites, earliest, rawEarliest, pastCeiling, items });
    }
    return events;
  }

  // Raw census runs before any scoped adapter exists, so `storedArrayOperands` cannot be called here.
  // Once `resolveCallees` finishes, cache raw write groups once per array literal across all chained bindings.
  function collectListWriteEvents(array, [rootName, rootOwner], scope) {
    if (calleesResolved) {
      listWriteEvents ??= new WeakMap();
      if (listWriteEvents.has(array)) return listWriteEvents.get(array);
    }
    const { scopeIds } = ALIAS_SCOPE_FACTS.get(aliasInit);
    const seen = new Map();
    const pending = [];
    function getOrEnqueue(name, owner, direct) {
      const key = `${ name }\0${ scopeId(scopeIds, owner) }`;
      let entry = seen.get(key);
      if (entry) {
        if (direct) entry.direct = true;
        return entry;
      }
      entry = { name, owner, direct, sites: new Set(), open: false, children: new Set(), writes: [] };
      seen.set(key, entry);
      pending.push(entry);
      return entry;
    }
    getOrEnqueue(rootName, rootOwner, true);
    const targets = chainedLiteralTargets.get(array)?.values();
    if (targets) for (const chainedEntry of targets) {
      const binding = resolveChainedTargetBinding(chainedEntry);
      if (binding !== undefined) getOrEnqueue(chainedEntry.node.name, binding, true);
    }
    for (const binding of pending) for (const ref of bindingReferences(binding.name, binding.owner)) {
      const alias = ownerAliasReads.get(ref);
      if (alias) {
        const child = getOrEnqueue(alias.name, alias.owner, binding.direct);
        if (!binding.direct && child !== binding) binding.children.add(child);
        continue;
      }
      const argPath = peelTransparentExprAncestorPath(scope.sourcePath(ref));
      const parentPath = argPath?.parentPath;
      const use = parentPath?.node;
      if (isCallShape(use)) {
        const fn = callCallees.get(use);
        const index = fn && !fn.async && !fn.generator ? use.arguments.indexOf(argPath.node) : -1;
        const param = index !== -1 && use.arguments.slice(0, index).every(arg => arg.type !== 'SpreadElement')
          ? dropLeadingThisParam(fn.params ?? [])[index] : null;
        if (param?.type === 'Identifier') {
          const child = getOrEnqueue(param.name, fn, false);
          if (binding.direct) child.sites.add(use);
          else if (child !== binding) binding.children.add(child);
        }
        continue;
      }
      if (!isMemberAccessNode(use) || unwrapRuntimeExpr(use.object) !== ref) continue;
      const host = peelTransparentExprAncestorPath(parentPath)?.parentPath?.node;
      const key = memberKeyName(use);
      if (host?.type === 'AssignmentExpression' && unwrapRuntimeExpr(host.left) === use && VALUE_FLOW_ASSIGN_OPS.has(host.operator)) {
        const items = expandListItems([host.right], scope);
        if (items.length) binding.writes.push({ host, items });
      } else if (isCallShape(host) && unwrapRuntimeExpr(host.callee) === use) {
        const raw = key === 'fill' ? host.arguments.slice(0, 1)
          : key === 'splice' ? host.arguments.slice(2)
          : key === 'push' || key === 'unshift' ? host.arguments : [];
        const items = raw.length ? expandListItems(raw, scope) : [];
        if (items.length) binding.writes.push({ host, items });
      }
    }
    propagateHelperCallSites(pending);
    const events = flattenListWriteEvents(array, pending, scope);
    if (calleesResolved) listWriteEvents.set(array, events);
    return events;
  }

  function operandCombinations(operands, scope) {
    const targets = [];
    const keyNodes = [];
    const seenKeys = new Set();
    const values = [];
    for (const op of operands) {
      const bare = unwrapRuntimeExpr(op);
      if (!bare) continue;
      if (bare.type === 'Identifier' && heldOwner(bare, scope).owner?.type === 'ObjectExpression') {
        targets.push(bare);
      }
      const keyName = computedKeyStaticName(bare);
      if (keyName !== null && !seenKeys.has(keyName)) {
        seenKeys.add(keyName);
        keyNodes.push(bare);
      }
      if (storedValueArms(bare).some(arm => staticArgumentOwner(arm, true) || census.localCallee(arm))) values.push(bare);
    }
    if (!targets.length || !keyNodes.length || !values.length) return [];
    if (targets.length * keyNodes.length * values.length > 16) return null;
    const combinations = [];
    for (const target of targets) for (const keyNode of keyNodes) for (const value of values) combinations.push([target, keyNode, value]);
    return combinations;
  }

  // When a local Reflect.set argument list changes conditionally, via shift/unshift or inside
  // a closed helper, combine its observed target, key and value operands as possible installs.
  function mutatedArgumentLists(array, rootBinding, scope, call = null, callPath = null) {
    const operands = new Set();
    let pastCeilingOperands = null;
    const bindingScopeNode = rootBinding[1] ?? programNode;
    const callEnd = call?.end ?? Infinity;
    for (const { sites, earliest, rawEarliest, pastCeiling, items } of collectListWriteEvents(array, rootBinding, scope)) {
      if (sites && call && callPath) {
        if (callEnd <= earliest && !writesPastCeiling(sites)
          && sites.every(site => provablyPrecedes(call, site))
          && noReassignmentReachesUsage({
            reassignmentNodes: sites,
            usagePath: callPath,
            usageNode: call,
            bindingScopeNode,
          })) continue;
        if (pastCeiling && callEnd <= rawEarliest && (writesPastCeiling(sites) || callEnd > earliest)) {
          pastCeilingOperands ??= new Set();
          for (const item of items) pastCeilingOperands.add(item);
          continue;
        }
      }
      for (const item of items) operands.add(item);
    }
    if (!pastCeilingOperands) return operandCombinations(operands, scope) ?? [];
    const combined = new Set(operands);
    for (const item of pastCeilingOperands) combined.add(item);
    return operandCombinations(combined, scope) ?? operandCombinations(operands, scope) ?? [];
  }

  // A list can be consumed more than once or through a local alias. Check uses of the actual
  // binding once per array. Spread and native apply pass its elements without handing out the array.
  function unchangedIndices(array, [name, owner], scope) {
    if (bareReadRefs.has('eval')) return false;
    unchangedArgumentLists ??= new WeakMap();
    if (unchangedArgumentLists.has(array)) return unchangedArgumentLists.get(array);
    const pending = new Set([{ name, owner }]);
    const targets = chainedLiteralTargets.get(array)?.values();
    if (targets) for (const entry of targets) {
      const binding = resolveChainedTargetBinding(entry);
      if (binding === undefined) {
        unchangedArgumentLists.set(array, false);
        return false;
      }
      if (entry.node.name !== name || binding !== owner) pending.add({ name: entry.node.name, owner: binding });
    }
    let stable = true;
    for (const binding of pending) {
      if ((!binding.owner || binding.owner === programNode) && exportedCallableNames.has(binding.name)
        || !bindingReferences(binding.name, binding.owner).every(ref => {
          const alias = ownerAliasReads.get(ref);
          if (alias) {
            pending.add(alias);
            return true;
          }
          const path = peelTransparentExprAncestorPath(scope.sourcePath(ref))?.parentPath;
          const use = path?.node;
          if (use?.type === 'SpreadElement'
            || use?.type === 'AssignmentExpression' && use.operator === '=' && unwrapRuntimeExpr(use.left) === ref) return true;
          if (isCallShape(use)) {
            // Invoker overrides are still being collected. Looking at this use must not publish a call pairing.
            const pairing = callPairing(use, programNode, invokerOptions);
            return pairing.arrayLike === ref && (builtinCallee(pairing.callee)
              || storedMutatorInvocation(pairing, invokerOptions)?.resolvedMutator);
          }
          if (!isMemberAccessNode(use) || unwrapRuntimeExpr(use.object) !== ref) return false;
          const parent = path.parentPath?.node;
          const key = memberKeyName(use);
          if (key === 'length' || canonicalArrayIndex(key) !== null) {
            return !isMemberMutationContext(use, parent, path.parentPath?.parentPath?.node);
          }
          if (parent?.type !== 'AssignmentExpression' || parent.left !== use) return false;
          return use.computed && (rawWellKnownKey(use.property, scope) === 'iterator' || pureIteratorKey(use.property, pureEntryOf));
        })) {
        stable = false;
        break;
      }
    }
    unchangedArgumentLists.set(array, stable);
    return stable;
  }

  // Explicit property stores feed the same graph as assignment, filed with the record's other writes
  // before anyone reads it (`finalize`). Merely passing a constructor to a builtin still creates no
  // namespace obligation.
  function fileExplicitStoreWrites(resolvedCallees) {
    for (const node of callNodes) {
      const disposition = callDisposition(node, resolvedCallees);
      const indexed = disposition.pairing.argsUnknown && disposition.pairing.resolvedMutator;
      const store = disposition.builtin && (disposition.decided ? builtinCallees.get(node)
        : indexed?.namespace === 'Reflect' && indexed.method === 'set' && indexed);
      if (!store?.namespace) {
        if (disposition.callee) continue;
        recordHopInvocation(node, (receiver, args, method) => {
          const key = memberKeyName(method);
          const donor = unwrapRuntimeExpr(method.object);
          // For a borrowed method only the actual receiver gets the installed values.
          if (receiver?.type === 'Identifier' && donor?.type === 'Identifier' && receiver.name === donor.name) return;
          if (!['fill', 'push', 'unshift', 'splice'].includes(key) || !args.length
            || readValues(aliasInit, donor, new Set()).every(value => value.type !== 'ArrayExpression')) return;
          const values = key === 'fill' ? args.slice(0, 1) : key === 'splice' ? args.slice(2) : args;
          for (const value of values) fileSlotWrite(receiver, value, { scopes: referenceScopes.get(node) }, null);
        });
        continue;
      }
      if (store.namespace === 'Reflect' && store.method === 'set' && store.args[3]?.type === 'SpreadElement') {
        recordRestSetCall(node, store);
      }
      const operands = store.namespace === 'Reflect' && store.method === 'set'
        && storedArgumentLists(node, disposition.pairing.callee === peelToBareExpr(node.callee) ? node.arguments : store.args);
      const spread = operands && operands.lists.some(list => mutatorTarget('set', list)?.type === 'Identifier'
        && storedValueArms(list[2]).some(arm => staticArgumentOwner(arm, true) || census.localCallee(arm))) ? operands : null;
      if (spread && !spread.possible) {
        const [args] = spread.lists;
        store.args = args;
      }
      const entries = spread?.possible ? spread.lists.flatMap(list => mutatorInstalledValues('Reflect', 'set', list))
        : mutatorInstalledValues(store.namespace, store.method, store.args, { accessors: true });
      if (borrowedCalls && store.namespace === 'Object' && store.method === 'defineProperty') disposition.definedProperties = entries;
      for (const { targetNode, key, value } of entries) {
        if (!value) {
          // An opaque descriptor still changes which function a borrowed call can invoke.
          if (borrowedCalls) fileSlotWrite(targetNode, null, { scopes: referenceScopes.get(node) }, key);
          continue;
        }
        const target = unwrapRuntimeExpr(targetNode);
        // A fresh empty target whose result is discarded exposes no installed value.
        if (target?.type === 'ObjectExpression' && !target.properties.length && unreadCallResults.has(node)) continue;
        if (target?.type === 'Identifier' && (store.namespace !== 'Object' || unreadCallResults.has(node))) {
          installedTargetRefs.add(target);
        }
        const isReflectSet = target?.type === 'Identifier' && key !== null && store.namespace === 'Reflect' && store.method === 'set';
        const values = isReflectSet ? storedValueArms(value) : [value];
        let slot;
        let targetLiteral;
        for (const arm of values) {
          fileSlotWrite(targetNode, arm, { scopes: referenceScopes.get(node) }, key);
          if (!isReflectSet) continue;
          const ctor = staticArgumentOwner(arm, true);
          if (!ctor) {
            if (setSlots) slot ??= setSlotKey(target, key);
            if (!setSlots?.has(slot) && !census.localCallee(arm)) continue;
          }
          slot ??= setSlotKey(target, key);
          if (targetLiteral === undefined) targetLiteral = closedSetTargetLiteral(target);
          const possible = spread?.possible || values.length > 1;
          pushMultimap(setSlots ??= new Map(), slot, { site: node, target, value: arm, ctor, possible });
          const prevSlot = setSlotIdOfValue?.get(arm);
          const sameSlot = prevSlot === undefined || prevSlot === slot;
          (setSlotIdOfValue ??= new WeakMap()).set(arm, sameSlot ? slot : null);
          if (sameSlot && targetLiteral) (setSlotLiteralOfValue ??= new WeakMap()).set(arm, targetLiteral);
          else setSlotLiteralOfValue?.set(arm, null);
          if (ctor) census.storedConstructors = storedConstructors;
        }
      }
    }
  }

  // Classify non-primitive arguments through their resolved callee's parameter disposition.
  // Known builtins use their dedicated argument census; unreadable calls and unpaired lists escape.
  function disposeArguments({ callableScope, resolvedCallees }) {
    const kept = new Set();
    const argumentFactCache = new WeakMap();
    // ... and a value a function of this file takes stays in code the file sees: whatever the census cannot
    // follow it to there is a read the claims do not attribute, so it is filed as one besides
    function handOut(value, toLocalCallee) {
      escaped.add(value);
      if (toLocalCallee) unnamedReadSources.push(value);
    }
    // A replaceable callee may still invoke its initial writer or a writer returned by its factory.
    function notePossibleWriter(invoked, argument, index) {
      if (!isCallShape(invoked) && !getFallbackBranchSlots(invoked)
        && (invoked?.type !== 'Identifier' || !aliasInit.has(invoked.name))) return;
      const owner = staticArgumentOwner(argument, true);
      if (!owner) return;
      function note(value) {
        const writer = calleeFunctionOf(value, localCallables, callableScope);
        if (writer && !writer.async && !writer.generator && RECORDED_MUTATION_ROOTS.get(programNode)?.scopesWithStores.has(writer)) {
          noteStaticArgument(dropLeadingThisParam(writer.params)[index], owner, true);
        }
      }
      let values = [invoked];
      if (invoked.type === 'Identifier') {
        const scopes = aliasReferenceScopes(aliasInit, invoked);
        const entries = bareReadRefs.has('eval') ? aliasEntriesInScope(aliasInit, invoked.name, scopes)
          : receiverEntries(invoked, scopes, censusPaths ??= new Map(), programNode);
        values = entries.map(entry => entry.value);
      }
      const selection = values.some(value => getFallbackBranchSlots(unwrapRuntimeExpr(value)));
      for (const value of flattenBranchingValueNodes(values, { andRightOnly: true })) {
        if (selection && literalGuardSkips(callableScope.sourcePath(value))) continue;
        const source = heldOwner(unwrapRuntimeExpr(value), callableScope).owner ?? value;
        if (!isCallShape(source)) note(value);
        else {
          const factory = calleeFunctionOf(invocationOf(source).callee, localCallables, callableScope);
          if (factory && !factory.async && !factory.generator) {
            for (const returned of flattenBranchingValueNodes(calleeReturnValues(factory))) note(returned);
          }
        }
      }
    }
    for (const node of callNodes) {
      const { deferred, pairing, callee, builtin, decided } = callDisposition(node, resolvedCallees);
      const args = decided ? pairing.args : node.arguments ?? pairing.args;
      if (preserveRealmReads) {
        const fn = builtin && builtinCallees.get(node);
        const member = unwrapRuntimeExpr(pairing.callee);
        const observed = fn?.namespace && fn.returns?.observesKeys;
        if (typeof observed === 'number') {
          if (args[0] && args[observed]) propertyProbes.push([args[0], args[observed]]);
        } else if (observed === 'ownStrings' || observed === 'ownKeys') {
          // The static definitions name string properties; symbol-only enumeration cannot see them.
          if (args[0]) propertyProbes.push([args[0], null]);
        } else if (!fn?.namespace && isMemberAccessNode(member) && args.length) {
          const method = memberKeyName(member);
          const target = Object.hasOwn(pairing, 'thisArg') ? pairing.thisArg : member.object;
          const index = objectMethods[method]?.observesKeys;
          if (target && index !== undefined && args[index]) propertyProbes.push([target, args[index]]);
          else if (target && method === null && member.computed) propertyProbes.push([target, args, member.property]);
        }
      }
      // ... and the RECEIVER an invoker hands its function (`f.call(t)`): `this` reaches whatever the
      // callee does with it, which no parameter pairing answers - an unresolved callee, or one that
      // reads `this`, hands it out; a builtin keeps the builtin-argument policy
      function ownComparedCallee(expr, target) {
        let compared = peelReceiverSequenceTail(unwrapRuntimeExpr(expr));
        if (compared?.operator === '||' && compared.right?.value === 0) {
          compared = peelReceiverSequenceTail(unwrapRuntimeExpr(compared.left));
        }
        if (compared?.type === 'ConditionalExpression' && unwrapRuntimeExpr(compared.test)?.operator === '!') {
          compared = unwrapRuntimeExpr(compared.consequent);
        }
        if (target?.type === 'Identifier' && (compared?.type === 'Identifier' || isMemberAccessNode(compared))) {
          return comparedInvocation(callableScope.sourcePath(node), compared, target, pureEntryOf);
        }
        const comparedTarget = compared?.type === 'ConditionalExpression' && compared.alternate?.type === 'Identifier'
          ? pureEntryTarget(pureEntryOf(unwrapRuntimeExpr(compared.consequent))) : null;
        let test = compared?.test && peelReceiverSequenceTail(compared.test);
        while (test?.operator === '&&' && comparedTarget?.member
          && testsStaticWriteFlag(test.right, comparedTarget.global, comparedTarget.member, { inherited: true })) {
          test = peelReceiverSequenceTail(test.left);
        }
        if (!comparedTarget?.member || target?.type !== 'Identifier'
          || !testsOriginalStatic(test, comparedTarget.member, target.name)) return null;
        return comparedTarget;
      }
      const receiver = decided && pairing.thisArg?.type !== 'SpreadElement' ? pairing.thisArg : null;
      if (receiver && !PRIMITIVE_LITERAL_TYPES.has(unwrapRuntimeExpr(receiver)?.type)) {
        if (ownComparedCallee(pairing.callee, unwrapRuntimeExpr(receiver))) {
          // Own emitted static comparison keeps its raw receiver across repeated passes.
        } else if (builtin) builtinArguments.add(receiver);
        else if (!callee || thisReaders.has(callee)) handOut(receiver, !!callee);
      }
      let ownComparedArg = null;
      if (node.arguments?.length && isMemberAccessNode(node.callee)) {
        const invokeKey = memberKeyName(node.callee);
        const [firstArg, secondArg] = node.arguments;
        const bound = invokeKey === 'bind' && node.arguments.length === 2
          && isMemberAccessNode(node.callee.object) && memberKeyName(node.callee.object) === 'call';
        const compared = (invokeKey === 'call' || bound || invokeKey === 'bind' && node.arguments.length === 1)
          && ownComparedCallee(bound ? firstArg : node.callee.object, unwrapRuntimeExpr(bound ? secondArg : firstArg));
        if (compared) {
          ownComparedArg = bound ? secondArg : firstArg;
          if (isBuiltinMutator({ namespace: compared.global, method: compared.member })) {
            const roots = RECORDED_MUTATION_ROOTS.get(programNode);
            if (roots) roots.uncountedWrite = true;
          }
        } else if (bound && pureEntryTarget(pureEntryOf(node.callee.object.object))?.member) {
          const cond = callableScope.sourcePath(node)?.parentPath;
          const seq = cond?.node?.type === 'ConditionalExpression' && cond.node.alternate === node
            ? cond.parentPath?.node : null;
          const assign = seq?.type === 'SequenceExpression' && seq.expressions.length >= 2
            && seq.expressions.at(-1) === cond.node ? seq.expressions.at(-2) : null;
          if (assign?.operator === '=' && ownComparedCallee(assign.right, unwrapRuntimeExpr(secondArg))) {
            ownComparedArg = secondArg;
          }
        }
      }
      let beforeExposure;
      // Primitive literals carry no constructor reference.
      args.forEach((argument, index) => {
        if (argument === pairing.ignoredBoundReceiver || argument === ownComparedArg
          || PRIMITIVE_LITERAL_TYPES.has(unwrapRuntimeExpr(argument)?.type)) return;
        if (!callee && !builtin && !pairing.argsUnknown) notePossibleWriter(peelCalleeValue(pairing.callee), argument, index);
        if (!decided) {
          handOut(argument, !!callee);
          return;
        }
        if (builtin) {
          builtinArguments.add(argument);
          return;
        }
        // An unresolved callee hands the argument out by definition. No body analysis can narrow it.
        if (!callee) {
          // A local class factory can read statics of an argument even when its body
          // cannot be paired (for example new this in an inheritable static method).
          escaped.add(argument);
          const actual = unwrapRuntimeExpr(argument);
          const host = callableScope.classStaticChains.size && actual?.type === 'Identifier'
            && declarations.resolve(actual.name, referenceScopes.get(actual) ?? []);
          if (closedParameterHosts.has(host) && callableScope.classStaticChains.has(host)) unnamedReadSources.push(argument);
          const invoked = peelCalleeValue(pairing.callee);
          const member = invoked?.type === 'Identifier' ? heldOwner(invoked, callableScope).owner : invoked;
          if (!isMemberAccessNode(member)) return;
          const owner = peelCalleeValue(member.object);
          const key = staticMemberKeyName(member);
          if (owner?.type !== 'Identifier' || !localCallables.has(owner.name)) return;
          const held = heldOwner(owner, callableScope);
          if (!CENSUS_CONTAINER_TYPES.has(held.owner?.type)) return;
          const replaceable = !CLASS_NODE_TYPES.has(held.owner.type) || callableScope.containerThis.get(held.owner) === true;
          const staticOwner = staticArgumentOwner(actual, replaceable);
          if (!staticOwner) return;
          if (invoked !== member && (held.owner.type !== 'ObjectExpression' || !possibleSavedWriter(member, node, pairing))) return;
          if (CLASS_NODE_TYPES.has(held.owner.type) && held.links.some(([name, binding]) => openedBy('statics', name, binding))) {
            unnamedReadSources.push(argument);
          }
          if (key === null && held.owner.type !== 'ArrayExpression') return;
          // An open literal can skip callee resolution. Only a store on this key can install a replacement.
          if (unrootedKeys.has(key) && held.owner.type === 'ObjectExpression' && !callableScope.replaceableMethods.has(member)) {
            ownerCallSlot(held.owner, member, callableScope, []);
          }
          const replacements = callableScope.replaceableMethods.get(member);
          const array = held.owner.type === 'ArrayExpression';
          const statement = array && callableScope.sourcePath(node)?.parentPath;
          const fixed = statement?.node?.expression === node
            && storedArraySlotAt(held.owner, member.object, canonicalArrayIndex(memberKeyName(member)), statement, programNode);
          const methods = fixed || [...array ? held.owner.elements : containerSlotValues(held.owner, key), ...replacements ?? []];
          const borrowed = borrowedWriterSlots?.get(held.owner)?.get(key);
          if (borrowed && (writesPastCeiling(borrowed.calls) || !noReassignmentReachesUsage({
            reassignmentNodes: borrowed.calls,
            usagePath: callableScope.sourcePath(member),
            bindingScopeNode: programNode,
          }))) methods.push(...borrowed.values);
          const slotInstalls = collectMethodSlotCandidates(held, owner, key, fixed, methods);
          const mayBeDefinite = node.callee === member && !node.optional && !borrowed && !replacements?.length;
          for (const value of dedupeMethodCandidates(methods, slotInstalls.checkedSlots, slotInstalls.untrackedValues)) {
            const reach = methodValueReach(member, key, value, slotInstalls, mayBeDefinite);
            if (!reach.any) continue;
            const fn = value?.type === 'Identifier' ? calleeFunctionOf(value, localCallables, callableScope) : value;
            if (!FUNCTION_LIKE_NODE_TYPES.has(fn?.type)) continue;
            // A literal method or a class static reached through this can still run its original writer.
            const param = dropLeadingThisParam(fn.params)[index];
            if (held.owner.type === 'ObjectExpression' && thisReaders.has(fn)
              && receiverSkipsArgument(fn, param, pairing, member, callableScope)) continue;
            const definite = node.callee === member && !node.optional && (fixed?.length === 1 && fixed[0] === value
              || mayBeDefinite && reach.definite && objectLiteralSlotMember(held.owner, key));
            noteStaticArgument(param, staticOwner, replaceable, definite && staticArgumentOwner(actual) === staticOwner ? node : null);
          }
          return;
        }
        switch (argumentKeptBy({
          pairing,
          index,
          scopeFacts: callableScope,
          factCache: argumentFactCache,
          callee,
          referencesArguments,
        })) {
          // an argument the pattern BINDS is the pairer's to answer for, and one the callee DROPS
          // reaches nothing at all: neither is let go, neither is held
          case 'bound': case 'dropped': break;
          case 'returned':
            if (deferred) escaped.add(argument);
            else passthrough.set(node, argument);
            break;
          // a parameter READ is not a statically resolved member claim: the body can spell
          // `ns.ownKeys` without either detector attributing it to Reflect. both flavors therefore
          // carry the family through that argument, even though the callee keeps the value local
          case 'held': handOut(argument, true); break;
          case 'guarded':
            if (beforeExposure ??= initialMemberMayBeRead(peelCalleeValue(pairing.callee), callee)) kept.add(argument);
            else handOut(argument, true);
            break;
          case 'global-covered': kept.add(argument); break;
          default: handOut(argument, true);
        }
      });
    }
    return kept;
  }
  // A named static after an unknown selection needs only that key when every own slot holds
  // a realm constructor. Reuse the scoped alias, call-return and container-slot canons; nested
  // user containers, accessors, spreads and unaccountable sources keep the whole-family answer.
  // Container writes can reach the source through aliases, so they keep that fallback too.
  function opaqueSelectionNames(source, state, memo, selectedKey = null) {
    if (written.size) {
      if (selectedKey === null) return null;
      const selection = receiverSlotRead(source, selectedKey);
      if (!memberSlotPath(selection).keys || censusSlotWritten(programNode, aliasInit, selection, true)
        || recordedSlotWrite(programNode, aliasInit, selection)) return null;
    }
    const core = unwrapRuntimeExpr(source);
    const key = core?.type === 'Identifier' ? chainRootValues(aliasInit, core, new Set(), state.roots)
      : isMemberAccessNode(core) ? chainSlotValues(aliasInit, core, state, written).values
        : CALL_CALLEES.get(programNode)?.get(core) ?? core;
    if (memo.has(key)) return memo.get(key);
    memo.set(key, null);
    const names = new Set();
    const pending = [[source, false]];
    const seen = new Set();
    while (pending.length) {
      const [raw, slot] = pending.pop();
      const value = unwrapRuntimeExpr(installedWriteValue(raw));
      if (!value || seen.has(value)) return null;
      seen.add(value);
      // A repeated transform sees the constructor imported for this same slot.
      const imported = slot && selectedKey !== null && entryToGlobalHint(pureEntryOf(value));
      if (imported && staticReceiverHint('static', imported) === 'function') {
        names.add(imported);
        continue;
      }
      if (value.type === 'Identifier' && classifyRealmReference(value) === 'maybe') return null;
      const alternatives = aliasedValues(aliasInit, value, new Set());
      if (alternatives.length !== 1 || alternatives[0] !== value) {
        for (const alternative of alternatives) pending.push([alternative, slot]);
        continue;
      }
      const branches = selectingValueArms(value);
      const callee = CALL_CALLEES.get(programNode)?.get(value);
      if (branches || callee && !callee.async && !callee.generator) {
        for (const alternative of branches ?? calleeReturnValues(callee)) pending.push([alternative, slot]);
        continue;
      }
      if (slot) {
        const root = runtimeChainRoot(value);
        const name = value.type === 'Identifier' ? value.name : globalProxyMemberName({ node: value });
        if (staticReceiverHint('static', name) !== 'function' || root?.type !== 'Identifier'
          || classifyRealmReference(root) !== 'proven') return null;
        names.add(name);
      } else if (isMemberAccessNode(value)) {
        const answer = chainSlotValues(aliasInit, value, state, written);
        if (answer.outside || !answer.values.length) return null;
        for (const alternative of answer.values) pending.push([alternative, false]);
      } else if ((value.type === 'ArrayExpression' || value.type === 'ObjectExpression')
        && !literalHasUnnameableSlot(value, selectedKey === null ? foldedPropertyKeyName : synthSlotName)) {
        const values = selectedKey === null ? containerSlotNodes(value) : containerSlotValues(value, selectedKey);
        for (const alternative of values) pending.push([alternative, true]);
      } else return null;
    }
    const answer = names.size ? names : null;
    memo.set(key, answer);
    return answer;
  }

  // a WELL-KNOWN SYMBOL off the realm's `Symbol` names one slot as surely as a string does
  // (`Map[Symbol.iterator]`): the key is known, only not a static's name, so the read reaches no static
  function isRealmWellKnownSymbol(value) {
    const node = peelToBareExpr(value);
    return isMemberAccessNode(node) && !node.computed
      && Object.hasOwn(knownBuiltInReturnTypes.staticProperties.Symbol, node.property?.name)
      && realmGlobalName(programNode, node.object) === 'Symbol';
  }
  // ... and so does every key whose VALUES this file spells: the property name is the value converted
  // (`String(value)`), whatever effect runs ahead of it, and each spelling folds - a literal, a bare
  // `undefined` or `void`, a template or `+` concat, both arms a selection may take, a member of an
  // enum this file declares, the slot of a literal read in place (`Symbol[[1, 2][0]]`) where it names
  // no static, and every value a bound name holds. the names it may be, or null where one value is no
  // spelling this file settles. A single name must also be claim-readable; a multi-name union
  // only enumerates injection candidates and does not prove one served slot.
  function censusKeyNames(keyNode, depth = 0, requireServed = true, proof = { served: true }) {
    const values = censusKeyValues(keyNode, new Set(), depth, proof);
    const names = values && [...new Set(values.map(String))];
    return requireServed && names?.length === 1 && !proof.served ? null : names;
  }
  // ... and the ONE key the census reads a key as once the walk is over - a pattern pairing a slot, a stamp
  // naming what a read or a slot hands out: the single name the canon folds it to, as the claims fold it. a
  // key several names may be, or a well-known symbol no slot is named by, is none. a key reassigned after the
  // read it names (`let K = 'Map'; var { [K]: P } = globalThis; K = 'Set'`) is every value written to it here and
  // the one reaching the read for the claim, so an escape of its binding keeps the narrow entry (accepted)
  function censusResolveKey({ node }) {
    const names = censusKeyNames(node);
    return names?.length === 1 && names[0] !== WELL_KNOWN_SYMBOL_KEY ? names[0] : null;
  }
  // A written iteration protocol makes a positional binding's key open. Global injection
  // must still serve the key that the replacement iterator yields.
  function arrayKeyUsesUnknownIterator({ value }) {
    if (value.pattern?.type !== 'ArrayPattern') return false;
    if (arrayIteratorMayBeWritten === undefined) {
      arrayIteratorMayBeWritten = true; // A recursive key query cannot assume the protocol is pristine.
      arrayIteratorMayBeWritten = slotWrites.some(({ dynamicReceiver }) => dynamicReceiver
        && mayBeArrayPrototype(programNode, aliasInit, dynamicReceiver));
    }
    return arrayIteratorMayBeWritten || recordedSlotWrite(programNode, aliasInit, receiverSlotRead(value.source, Symbol.iterator));
  }
  function uninitializedDeclarator(name, scopes, owner = declarations.resolve(name, scopes)) {
    const declaration = uninitializedDeclarations.get(owner)?.get(name);
    return declaration && bindingCounts.get(name)?.get(owner) === 1 && !isGuardedBinding(name, scopes, owner)
      && !unaccountableDeclarations.declares(name, scopes) ? declaration : null;
  }
  // Use the same initialization-order proof as the claim when a lexical key is
  // read in a closure. The census already owns the declaration and its references.
  let keyReferencesByBinding;
  function keyReferenceBinding(node, name) {
    return aliasBindingKey(aliasInit, name, aliasReferenceScopes(aliasInit, node));
  }
  const keyReadAdapter = {
    method: 'usage-pure',
    getBinding({ name, path }) {
      const entries = aliasEntriesInScope(aliasInit, name, aliasReferenceScopes(aliasInit, path.node));
      const fn = entries.length === 1 && entries[0].value;
      if (fn?.type !== 'FunctionDeclaration') return null;
      const declaration = sharedCallableScope().sourcePath(fn);
      // The lexical binding only accounts for part of a sloppy block function's uses.
      return declaration && !annexBHoistOutrunsBinding(declaration) ? { path: declaration } : null;
    },
    collectBindingReferences(path, name) {
      // A named export allows an importing module to call the function during initialization.
      keyReferencesByBinding ??= Map.groupBy([...nameUses, ...exportedSpecifierLocals], ref => keyReferenceBinding(ref, ref.name));
      return (keyReferencesByBinding.get(keyReferenceBinding(path.node, name)) ?? []).map(sharedCallableScope().sourcePath);
    },
  };
  // The key walk leaves these operands in the source. Its numeric or string result can
  // select one stored constructor without serving the static read on that constructor.
  function retainedKeyOperand(value, proof) {
    if (preserveRealmReads && proof.addition) proof.retainedAddition = true;
    return [value];
  }
  function censusKeyValues(node, seen, depth, proof) {
    if (depth > MAX_KEY_DEPTH) return null;
    const value = peelReceiverSequenceTail(unwrapRuntimeExpr(node));
    switch (value?.type) {
      case 'StringLiteral':
      case 'NumericLiteral': return [value.value];
      case 'BooleanLiteral': return retainedKeyOperand(value.value, proof);
      case 'NullLiteral': return retainedKeyOperand(null, proof);
      case 'Literal':
        if (value.regex || value.bigint !== undefined) return null;
        return value.value === null || typeof value.value === 'boolean' ? retainedKeyOperand(value.value, proof) : [value.value];
      case 'UnaryExpression': return value.operator === 'void' ? retainedKeyOperand(undefined, proof) : null;
      case 'ConditionalExpression': return joinKeyValues([value.consequent, value.alternate], seen, depth, proof, null);
      case 'LogicalExpression': return joinKeyValues([value.left, value.right], seen, depth, proof, null);
      case 'BinaryExpression': {
        const operands = { ...proof, addition: true };
        const sums = value.operator === '+' ? joinKeyValues([value.left, value.right], seen, depth, operands, (a, b) => a + b) : null;
        proof.served = operands.served;
        proof.retainedAddition ||= operands.retainedAddition;
        return sums;
      }
      case 'TemplateLiteral': {
        if (value.quasis.some(quasi => typeof quasi.value.cooked != 'string')) return null;
        const parts = value.quasis.flatMap((quasi, at) => at ? [value.expressions[at - 1], quasi] : [quasi]);
        return joinKeyValues(parts, seen, depth, proof, (a, b) => `${ a }${ b }`, part => part.type === 'TemplateElement' ? [part.value.cooked] : null);
      }
      case 'Identifier': {
        if (value.name === 'undefined' && classifyRealmReference(value) === 'proven') return retainedKeyOperand(undefined, proof);
        const scopes = aliasReferenceScopes(aliasInit, value) ?? [];
        const entries = aliasEntriesInScope(aliasInit, value.name, scopes);
        if (entries.length) {
          // A union remains useful for global injection, but a single name is served only
          // through the same binding shapes as claims. Equal writes are still several writes.
          const [entry] = entries;
          const key = aliasBindingKey(aliasInit, value.name, scopes);
          if (seen.has(key)) return null;
          // Indexed stores share the possible values of their counter. Only a fresh alias chain
          // has a context-independent answer, and the remaining depth budget is part of it.
          const cached = proof.knownArms && !seen.size ? valueSetAnswers(entries).writeKeyValues ??= [] : null;
          if (cached?.[depth] !== undefined) return cached[depth];
          if (cached) cached[depth] = null;
          if (entries.some(arrayKeyUsesUnknownIterator)) return null;
          if (entries.length !== 1 || !entry.keyAlias || entry.target
            && collectVarGuardsToDeclarator(
              declarations.resolve(value.name, scopes) ?? programNode,
              entry.target,
            )?.length !== 0) proof.served = false;
          const held = entries.length === 1 && entry.value.type ? [entry.value]
            : withinAliasWalkBudget(() => storedValues(aliasInit, value.name, new Set(seen).add(key), null, scopes));
          if (!held) return null;
          seen.add(key);
          const values = joinKeyValues(held, seen, depth, proof, null);
          if (cached) cached[depth] = values;
          return values;
        }
        const owner = declarations.resolve(value.name, scopes);
        const declaration = uninitializedDeclarator(value.name, scopes, owner);
        if (!declaration) return null;
        const path = syntheticNodeAncestry(programNode, declaration, censusPaths ??= new Map());
        if (!unwrittenLocalIsUndefined(path, owner ?? programNode, value)) return null;
        // A lexical read in another activation can throw before initialization. If the
        // claim keeps the key, its selected constructor still needs its static method.
        const { kind } = path.parentPath.node;
        if (proof.served && kind !== 'var'
          && findNearestVarScopeOwner(path)?.node !== (declarationScopeIn('var', scopes) ?? programNode)
          && !initializerReachesRead({
            adapter: keyReadAdapter,
            binding: { kind },
            declaratorNode: declaration,
            usagePath: sharedCallableScope().sourcePath(value),
            usageNode: value,
            requireInitialized: true,
          })) proof.served = false;
        return [undefined];
      }
    }
    if (isRealmWellKnownSymbol(value)) return [WELL_KNOWN_SYMBOL_KEY];
    const enumKey = enumMemberKey(value, false, false, preserveRealmReads && proof.addition ? proof : null);
    if (enumKey !== null) return [enumKey];
    // a literal read IN PLACE names its own slot: an index of an array, a data property of an object
    const container = isMemberAccessNode(value) ? unwrapRuntimeExpr(value.object) : null;
    if (container?.type !== 'ArrayExpression' && container?.type !== 'ObjectExpression') return null;
    const [slotKey = null, ...rest] = value.computed ? censusKeyNames(value.property, depth + 1) ?? [] : [value.property?.name];
    if (slotKey === null || rest.length || (container.type === 'ArrayExpression' && canonicalArrayIndex(slotKey) === null)) return null;
    const slot = containerSlotValues(container, slotKey, true);
    if (!slot.length) return container.type === 'ArrayExpression' ? [undefined] : null;
    // ... a spelling the claims' key canon does not read, so a slot naming a static stays unnamed: a
    // read is served by its key only where both canons name it
    const values = slot.length === 1 && slot[0] !== container ? censusKeyValues(slot[0], seen, depth + 1, proof) : null;
    if (values?.some(held => hasStaticDefinitionKey(String(held)))) proof.served = false;
    return values;
  }
  let exposedEnumValues;
  function enumReceiverExposed(object) {
    function binding(id) {
      return aliasBindingKey(aliasInit, id.name, aliasReferenceScopes(aliasInit, id));
    }
    if (!exposedEnumValues) {
      exposedEnumValues = new Set();
      for (const refs of bareReadRefs.values()) for (const ref of refs) exposedEnumValues.add(binding(ref));
      // A prefix only navigates to the next property. Passing the selected namespace or enum
      // itself to a call exposes its members, including reverse slots written through an alias.
      for (const member of memberUses) {
        const receiver = unwrapRuntimeExpr(member.object);
        if (isMemberAccessNode(receiver)) memberObjects.add(receiver);
        if (receiver?.type === 'Identifier' && invokedEnums?.has(receiver)) exposedEnumValues.add(binding(receiver));
      }
      for (const [pattern, source] of retainedPatterns) {
        const { root, keys } = memberChainKeys(source);
        if (root?.type !== 'Identifier') continue;
        for (const path of patternRootKeyPathsFor(pattern, null, null) ?? [[null]]) {
          exposedEnumValues.add(containerSlotKey(binding(root), slotPathKeys([...keys, ...path])));
        }
      }
      for (const member of memberUses) {
        if (memberObjects.has(member) && !invokedEnums?.has(member) && !invokedReceivers.has(member)) continue;
        const { root, keys } = memberSlotPath(member);
        if (keys) exposedEnumValues.add(containerSlotKey(binding(root), keys));
      }
    }
    const { root, keys } = memberChainKeys(object);
    return slotPathPrefixes(binding(root), keys).some((prefix, index) => exposedEnumValues.has(prefix)
      || index < keys.length && exposedEnumValues.has(`${ prefix }.*`));
  }

  // One enum declaration proof serves key values and own receivers. Value reads reject every
  // slot write; a receiver proof permits ordinary value replacements but rejects removal.
  // Qualified receivers retain the same raw mutation gates and delegate declaration lookup.
  function enumMemberKey(member, receiverOnly = false, reverse = false, proof = null) {
    const object = isMemberAccessNode(member) ? unwrapRuntimeExpr(member.object) : null;
    if (receiverOnly && !enumBlocks.size) return false;
    const name = object && (receiverOnly || object.type === 'Identifier') ? staticMemberKeyName(member) : null;
    const root = receiverOnly && object ? memberChainKeys(member).root : null;
    // The type resolver already established the enum declaration for a reverse lookup.
    // Only a handout of its object or a write to the indexed slot can invalidate the name.
    if (reverse) {
      if (root?.type !== 'Identifier' || isGuardedBinding(root.name, aliasReferenceScopes(aliasInit, root))) return false;
      if (object === root && !bareReadRefs.has(root.name) && !invokedEnums?.has(root.name)) return true;
      return !enumReceiverExposed(object) && (object === root || !censusSlotWritten(programNode, aliasInit, object));
    }
    if (receiverOnly && (name === null || root?.type !== 'Identifier' || isGuardedBinding(root.name, aliasReferenceScopes(aliasInit, root))
      || bareReadRefs.has(root.name) || censusSlotWritten(programNode, aliasInit, member, true))) return false;
    if (receiverOnly && isMemberAccessNode(object)) return null;
    if (object?.type !== 'Identifier') return receiverOnly ? false : null;
    const blocks = name === null ? null : enumBlocks.get(object.name);
    if (!blocks || invokedEnums?.has(object.name) || bareReadRefs.has(object.name)
      || isGuardedBinding(object.name, aliasReferenceScopes(aliasInit, object))
      || !receiverOnly && censusSlotWritten(programNode, aliasInit, member)) return receiverOnly ? false : null;
    const owner = declarations.resolve(object.name, aliasReferenceScopes(aliasInit, object) ?? []);
    for (const { node, scope } of blocks) {
      const declared = scope === owner ? findEnumMember(node, name) : null;
      if (receiverOnly && declared) return true;
      const initializer = unwrapRuntimeExpr(declared?.initializer);
      if (!['StringLiteral', 'NumericLiteral', 'Literal'].includes(initializer?.type)) continue;
      if (typeof initializer.value != 'string' && typeof initializer.value != 'number') continue;
      if (proof) {
        proof.retainedAddition = true;
        // Folding a method name must preserve a call made before the enum is initialized.
        if (proof.served && !initializerReachesRead({
          adapter: keyReadAdapter,
          declaratorNode: node,
          usagePath: sharedCallableScope().sourcePath(member),
          usageNode: member,
          requireInitialized: true,
        })) proof.served = false;
      }
      return initializer.value;
    }
    return receiverOnly ? false : null;
  }
  // the values of several key spellings: their union, or - where a `combine` joins them in order (a
  // concat, a template) - every combination, as long as their count stays one the folds can list
  function joinKeyValues(nodes, seen, depth, proof, combine, leaf = null) {
    let out = null;
    for (const node of nodes) {
      const values = leaf?.(node) ?? censusKeyValues(node, new Set(seen), depth + 1, proof);
      // A store may target a known arm even when another key is opaque. A concatenation needs every part.
      if (!values && proof.knownArms && !combine) continue;
      if (!values) return null;
      out = !out ? values : combine ? out.flatMap(done => values.map(value => combine(done, value))) : [...out, ...values];
      if (out.length > MAX_KEY_VALUES) return null;
    }
    return out ?? [];
  }
  // Keep named static selections separate from actual handouts and unknown calls. Pure still
  // retains the source namespace; global consumes the proven constructor candidates per key.
  function keepOpaqueReadSources(kept) {
    let patternSources;
    const slots = new Map();
    const memo = new WeakMap();
    const state = { names: new Set(), roots: new Map(), slots: new Map() };
    for (const [member] of opaqueReads) {
      const object = peelToBareExpr(member.object);
      const root = peelToBareExpr(runtimeChainRoot(object));
      const surfaceName = escapeStampedName(object, censusResolveKey);
      const realmSurface = POSSIBLE_GLOBAL_OBJECTS.has(surfaceName) && (root?.type === 'Identifier'
        ? classifyRealmReference(root) === 'proven' : isMemberAccessNode(object) && isKnownGlobalName(surfaceName));
      const reader = memberReaders.get(member);
      const key = reader ? staticMemberKeyName(reader) : null;
      const proof = { served: true };
      const namesForKey = censusKeyNames(member.property, 0, false, proof);
      const foldable = namesForKey !== null;
      const staticKey = hasStaticDefinitionKey(key);
      // The census can name a slot selected by addition while the consuming expression still
      // reads the static from its stored constructor. Keep the selected value available.
      const property = unwrapRuntimeExpr(member.property);
      if (preserveRealmReads && !realmSurface && namesForKey?.length === 1
        && property?.type === 'BinaryExpression' && property.operator === '+') {
        const selected = receiverSlotRead(member.object, namesForKey[0]);
        const use = staticKey ? null : climbTransparentWrapperPath(sharedCallableScope().sourcePath(member));
        const parent = use?.parentPath?.node;
        if (parent?.type === 'BinaryExpression' && parent.operator === 'in' && parent.right === use.node) {
          const tested = computedKeyStaticName(parent.left);
          if (tested === null || hasStaticDefinitionKey(tested)
            && (proof.retainedAddition || written.size && recordedSlotWrite(programNode, aliasInit, selected))) {
            kept.add(selected);
          }
        } else if (staticKey) {
          if (written.size && recordedSlotWrite(programNode, aliasInit, selected)) kept.add(selected);
        } else if (!(parent?.type === 'NewExpression' && parent.callee === use.node) && !valueIsDroppedAt(use)) {
          kept.add(key === null ? selected : receiverSlotRead(selected, key));
        }
      }
      if (preserveRealmReads && namesForKey?.length === 1 && POSSIBLE_GLOBAL_OBJECTS.has(namesForKey[0])
        && mayHaveSideEffects(member.property)) (effectfulRealmReaders ??= []).push(member);
      // A finite key union suffices for global injection. Pure still needs its retained
      // namespace when the claim cannot name that key through the same binding shape.
      // Preserve the selected owner when a later read needs its statics. A computed
      // method name on the constructor itself can still use the narrow entry.
      let selectedNames;
      const selectedKey = proof.retainedAddition && namesForKey?.length === 1 ? namesForKey[0] : null;
      if (selectedKey !== null && (staticKey
        || (patternSources ??= new Set(retainedPatterns.map(([, source]) => unwrapRuntimeExpr(source)))).has(member))) {
        proof.served = false;
        if (!slots.has(selectedKey)) slots.set(selectedKey, new WeakMap());
        selectedNames = opaqueSelectionNames(member.object, state, slots.get(selectedKey), selectedKey);
      }
      const source = selectedNames ? receiverSlotRead(member.object, selectedKey) : member.object;
      if (!realmSurface && foldable && !proof.served) kept.add(source);
      // A retained key can still select a native owner whose static needs a pure import.
      const needsCandidates = !foldable || preserveRealmReads && (namesForKey.length > 1 || !proof.served);
      const namedRead = !realmSurface && needsCandidates && staticKey;
      const names = selectedNames ?? (namedRead ? opaqueSelectionNames(member.object, state, memo) : null);
      if (names) {
        opaqueReads.set(member, names);
        kept.add(source);
      } else {
        if (!namedRead) opaqueReads.delete(member);
        if (!realmSurface && !foldable) {
          escaped.add(member.object);
          unnamedReadSources.push(member.object);
        }
        // ... and a realm constructor reached through a proxy owes its family however the member is
        // spelled: the read a destructure level pairs with borrows its receiver's span, which the
        // escape walk will not name
        const realm = !realmSurface && !foldable && isMemberAccessNode(object) ? realmGlobalName(programNode, object) : null;
        if (realm && hasNarrowEntry(realm)) ctorNames.add(realm);
      }
    }
  }
  // The receiver observes a binding at its read. A later write or a superseded initializer
  // still belongs to the other uses of that binding. Never assume source order across calls.
  function receiverEntries(node, scopes, paths, topLevel = null) {
    const entries = aliasEntriesInScope(aliasInit, node.name, scopes);
    if (entries.length < 2 || !topLevel && entries.every(entry => !entry.target)) return entries;
    const owner = scopes?.findLast(scope => isVarScopeBoundary(scope.type)) ?? programNode;
    const bindingScope = scopes && (declarations.resolve(node.name, scopes) ?? topLevel);
    if (!bindingScope || !nodeRangeContains(owner, bindingScope)) return entries;
    const usagePath = syntheticNodeAncestry(programNode, node, paths);
    if (!usagePath || readRunsDeferredWithin(usagePath, bindingScope)) return entries;
    let lastWrite = null;
    const reaching = entries.filter(({ target, value }) => {
      if (!target && !topLevel) return true;
      // Unlike a hoisted function, a var initializer writes the binding where its declaration runs.
      const source = target ?? value.source ?? value;
      const write = syntheticNodeAncestry(programNode, source, paths)?.parentPath?.node;
      if (target ? write?.type !== 'AssignmentExpression' || write.operator !== '=' || write.left !== target
        : write?.type !== 'VariableDeclarator' || write.init !== source) return true;
      const reassignmentNodes = [write];
      if (noReassignmentReachesUsage({ reassignmentNodes, usagePath, bindingScopeNode: bindingScope })) return false;
      if ((!lastWrite || provablyPrecedes(lastWrite, write))
        && reassignmentDominatesUsage({ reassignmentNodes, usagePath })) lastWrite = write;
      return true;
    });
    if (!lastWrite) return reaching;
    return reaching.filter(({ target, value }) => {
      const origin = target ?? value.source ?? value;
      const path = syntheticNodeAncestry(programNode, origin, paths);
      return !provablyPrecedes(origin, lastWrite) || !path || readRunsDeferredWithin(path, owner);
    });
  }
  function receiverValues(node, paths, slots, readSites) {
    const scopes = aliasReferenceScopes(aliasInit, node);
    return computeStoredValues(aliasInit, node.name, new Set(), slots, scopes, receiverEntries(node, scopes, paths), readSites);
  }
  // Trace value positions in both directions using the completed alias and caller census.
  // The collection policy asks for one origin and checks every consumer of that value.
  function retainBorrowedPrototypeReads(retain, paths) {
    const patternSites = new WeakMap();
    const state = { names: new Set(), roots: new Map(), slots: new Map() };
    let wildcardWrite;
    function symbolWritten() {
      return symbolWriteTargets && (wildcardWrite ??= [...symbolWriteTargets].some(([target, key]) => {
        // A known property name, including a numeric loop index, cannot replace a symbol.
        const keyValue = origin(key)?.value;
        if (typeof keyValue === 'number' || typeof keyValue === 'string') return false;
        const sources = target?.type === 'Identifier' ? receiverValues(target, paths, null, patternSites) : [target];
        return !sources.length || sources.some(source => {
          const value = origin(source);
          return value?.type !== 'ObjectExpression' && value?.type !== 'ArrayExpression';
        });
      }));
    }
    function pathOf(node) { return climbTransparentWrapperPath(syntheticNodeAncestry(programNode, node, paths)); }
    function keyOf(node) { return escapeStampedName(node, censusResolveKey); }
    function nameOf(read) {
      const name = realmGlobalName(programNode, read);
      if (name || !hasPureImports || !isMemberAccessNode(read)) return name;
      const key = importedRealmMember(read, keyOf, pureEntryOf);
      return key && hasConstructorEntry(key) ? key : null;
    }
    function closedFunction(fn) { return fn && !fn.async && !fn.generator && borrowedCallers?.has(fn) && !referencesArguments(fn); }
    function origin(source) {
      const seen = new Set();
      let node = peelCalleeValue(source);
      while (node && !seen.has(node)) {
        seen.add(node);
        let values;
        if (node.type === 'Identifier' && classifyRealmReference(node) !== 'proven') {
          values = receiverValues(node, paths, null, patternSites);
        } else if (isMemberAccessNode(node) && !nameOf(node)) {
          const slot = chainSlotValues(aliasInit, node, state, written, null, true);
          if (slot.outside || slot.absent || !slot.values.length) return node;
          values = slot.values;
        } else if (closedFunction(callCallees.get(node))) values = calleeReturnValues(callCallees.get(node));
        else return node;
        if (values.length !== 1) return null;
        node = peelCalleeValue(values[0]);
      }
      return null;
    }
    function native(node) { return optedOutNodes.has(patternSites.get(node) ?? node) || isOptedOut(node, true); }
    function prototypeOwner(node) { return isMemberAccessNode(node) && keyOf(node) === 'prototype' ? node.object : null; }
    function symbolKey(method, key, entry) {
      if (!method.computed) return false;
      const symbol = origin(method.property);
      return pureEntryOf(method.property) === entry
        || isMemberAccessNode(symbol) && keyOf(symbol) === key && nameOf(origin(symbol.object)) === 'Symbol';
    }
    function slotWritten(method) {
      return censusSlotWritten(programNode, aliasInit, method) || method.computed && memberReadKeyName(method) === null && symbolWritten();
    }
    function lookup(method, family) {
      if (!isMemberAccessNode(method) || slotWritten(method)) return false;
      const key = keyOf(method);
      if (key === 'has' || key === 'delete') return true;
      if (key === 'get') return family.endsWith('Map');
      return (family === 'Map' || family === 'Set') && (key === 'clear' || symbolKey(method, 'iterator', 'symbol/iterator'));
    }
    // Only the immediately preceding installation can prove what the direct borrow will call.
    function observesInstalledBrand(call, method, owner) {
      if (call.callee?.object !== method || call.callee.computed || method.computed || method.object.computed
        || method.object.object !== owner || owner?.type !== 'Identifier') return false;
      const statement = pathOf(call)?.parentPath;
      if (statement?.node.type !== 'ReturnStatement' || statement.node.argument !== call) return false;
      const body = statementListOf(statement.parentPath?.node);
      const previous = body?.[body.indexOf(statement.node) - 1]?.expression;
      const entries = callDispositions.get(previous)?.definedProperties;
      if (entries?.length !== 1 || spineHasOptionalHop(previous)) return false;
      const [{ targetNode, key, value: fn }] = entries;
      const target = prototypeOwner(targetNode);
      const ctor = origin(owner);
      if (target?.type !== 'Identifier' || origin(target) !== ctor || key !== keyOf(method)
        || !native(ctor) || symbolWritten() || fn?.type !== 'FunctionExpression' || fn.async || fn.generator
        || fn.params.some(param => param.type !== 'Identifier') || fn.body.body.length !== 1 || !thisReaders.has(fn)) return false;
      // Every occurrence of this must be the input of a brand test. No call may publish it through eval.
      const terms = [singleReturnBodyExpression(fn.body)];
      for (const term of terms) {
        const expr = unwrapRuntimeExpr(term);
        if (expr?.type === 'BinaryExpression') {
          if (expr.operator === 'instanceof' && unwrapRuntimeExpr(expr.left)?.type === 'ThisExpression'
            && expr.right.type === 'Identifier' && origin(expr.right) === ctor) continue;
          terms.push(expr.left, expr.right);
        } else if (expr?.type !== 'Identifier' && !PRIMITIVE_LITERAL_TYPES.has(expr?.type)) return false;
      }
      return true;
    }
    function everyUse(read, accept, consumed, acrossCalls) {
      const positions = new Set();
      function binding(target, declaration, scope) {
        if (target?.type !== 'Identifier' || exportedCallableNames.has(target.name)) return false;
        referencesByName ??= Map.groupBy(nameUses, ref => ref.name);
        const references = referencesByName.get(target.name);
        if (references) for (const ref of references) {
          const parent = pathOf(ref)?.parentPath?.node;
          if (ref === target || parent?.type === 'AssignmentExpression' && parent.operator === '=' && parent.left === ref) continue;
          const scopes = aliasReferenceScopes(aliasInit, ref);
          const reaches = scope ? declarations.resolve(ref.name, scopes ?? []) === scope
            : receiverEntries(ref, scopes, paths).some(entry => {
              if (entry.target) return entry.target === target;
              return nodeRangeContains(declaration, entry.value) || nodeRangeContains(entry.value.pattern, declaration);
            });
          if (reaches) positions.add(ref);
        }
        return true;
      }
      const site = patternSites.get(read);
      if (site && isDestructurePattern(site.value)) return true;
      if (site || read.type === 'ClassDeclaration') {
        if (!binding(site ? site.value : read.id, site ?? read)) return false;
      } else positions.add(read);
      for (const value of positions) {
        const path = pathOf(value);
        const node = path?.node;
        const up = path?.parentPath;
        const parent = up?.node;
        const accounted = consumed?.(node);
        if (accounted === false) return false;
        if (accounted) continue;
        if (!parent) return false;
        if (parent.type === 'ExpressionStatement' || parent.type === 'UnaryExpression' && parent.operator === 'void'
          || FUNCTION_LIKE_NODE_TYPES.has(parent.type) && parent.params?.includes(node)) continue;
        if (parent.type === 'SequenceExpression') {
          if (parent.expressions.at(-1) === node) positions.add(parent);
        } else if (parent.type === 'ConditionalExpression' && parent.test !== node) {
          positions.add(parent);
        } else if (parent.type === 'VariableDeclarator' && parent.init === node) {
          if (!binding(parent.id, parent)) return false;
        } else if (parent.type === 'AssignmentExpression' && parent.operator === '=' && parent.right === node) {
          if (!declarations.declares(parent.left.name, referenceScopes.get(parent.left) ?? [])
            || !binding(parent.left, parent)) return false;
          positions.add(parent);
        } else if (acrossCalls && (parent.type === 'ReturnStatement'
          || parent.type === 'ArrowFunctionExpression' && parent.body === node)) {
          const fn = findEnclosingFunctionLikePath(up)?.node;
          if (!closedFunction(fn)) return false;
          for (const { callee } of borrowedCallers.get(fn)) {
            const call = pathOf(callee)?.parentPath?.node;
            if (callCallees.get(call) !== fn) return false;
            positions.add(call);
          }
        } else if (acrossCalls && parent.type === 'CallExpression' && closedFunction(callCallees.get(parent))
          && !isMemberAccessNode(peelCalleeValue(parent.callee)) && parent.arguments.includes(node)) {
          const fn = callCallees.get(parent);
          const pairing = invocationOf(parent);
          if (pairing.argsUnknown || !binding(dropLeadingThisParam(fn.params)[pairing.args.indexOf(node)], fn, fn)) return false;
        } else if (isPropertyNode(parent) && parent.value === node && up.parentPath?.node.type === 'ObjectExpression') {
          const holder = up.parentPath.node;
          const key = synthSlotName(parent);
          if (key === null || !everyUse(holder, (ref, memberPath) => {
            const member = memberPath?.node;
            if (!isMemberAccessNode(member) || member.object !== ref || censusSlotWritten(programNode, aliasInit, member)) return false;
            const slot = keyOf(member);
            const field = slot !== null && objectLiteralSlotMember(holder, slot);
            if (!field || field.method || field.kind === 'get' || field.kind === 'set'
              || memberPath.parentPath?.node.callee === member) return false;
            if (slot === key) positions.add(member);
            return true;
          })) return false;
        } else if (!accept(node, up)) return false;
      }
      return true;
    }
    const byOperand = new Map();
    const pending = new Set();
    for (const [call, { callee, thisArg }] of borrowedCalls) {
      const method = origin(callee);
      if (!isMemberAccessNode(method)) continue;
      const owner = prototypeOwner(origin(method.object));
      const family = nameOf(origin(owner));
      if (!COLLECTION_FAMILIES.has(family) || !lookup(method, family) && !observesInstalledBrand(call, method, owner)) continue;
      const borrow = { family, callee, method, owner, thisArg, instance: origin(thisArg) };
      for (const operand of [thisArg, callee, method.object, owner]) pushMultimap(byOperand, operand, borrow);
      pending.add(borrow);
    }
    for (const seed of pending) {
      const { family } = seed;
      const calls = new Set();
      const consumed = new Set();
      const classes = new Set();
      const work = new Map();
      let needed = false;
      function use(operand) {
        const read = origin(operand);
        if (read) {
          consumed.add(operand);
          if (!work.has(read)) work.set(read, false);
        }
        return read;
      }
      function owner(operand) {
        let read = use(operand);
        const seen = new Set();
        while (CLASS_NODE_TYPES.has(read?.type)) {
          if (seen.has(read) || classMayReplaceInstance(read) || classReachesItselfUnnamed(read)) return null;
          seen.add(read);
          if (!classes.has(read)) {
            classes.add(read);
            walkAstNodes({ root: read.body, visit(node) {
              if (node.type === 'ThisExpression' || node.type === 'CallExpression' && node.callee.type === 'Super') work.set(node, true);
            } });
          }
          read = use(read.superClass);
        }
        return isMemberAccessNode(read) && keyOf(read) === 'constructor' ? use(prototypeOwner(use(read.object))) : read;
      }
      function addAllocation(instance) {
        if (work.get(instance) === true) return true;
        const call = isCallShape(instance) && builtinCallees.get(instance);
        const args = call?.namespace === 'Reflect' && call.method === 'construct' ? call.args : null;
        const read = owner(instance?.type === 'NewExpression' ? instance.callee : args?.[0]);
        if (nameOf(read) !== family || args?.[2] && nameOf(owner(args[2])) !== family) return false;
        work.set(instance, true);
        needed ||= native(read);
        return true;
      }
      function connectBorrow(call) {
        if (calls.has(call)) return true;
        if (call.family !== family || !addAllocation(call.instance)) return false;
        calls.add(call);
        consumed.add(call.thisArg);
        use(call.callee);
        use(call.method.object);
        const constructor = use(call.owner);
        needed ||= native(constructor);
        return true;
      }
      function observe(other, prototype) {
        const peer = use(other);
        return nameOf(prototype ? use(prototypeOwner(peer)) : classes.has(peer) ? owner(other) : peer) === family;
      }
      function accepts(node, parentPath, instance) {
        const parent = parentPath.node;
        const test = parentPath.parentPath?.node;
        if (parent.type === 'BinaryExpression' && parent.operator === 'instanceof') {
          // A custom @@hasInstance receives the tested instance and can publish it.
          if (symbolWritten()) return false;
          return instance ? parent.left === node && observe(parent.right, false)
            : parent.right === node && addAllocation(origin(parent.left));
        }
        if (!instance) {
          if (parent.type === 'NewExpression' && parent.callee === node) return addAllocation(parent);
          const call = builtinCallees.get(parent);
          return family === 'Map' && (isMemberAccessNode(parent) && parent.object === node && keyOf(parent) === 'groupBy'
            && isCallShape(test) && test.callee === parent
            || call?.namespace === 'Map' && call.method === 'groupBy' && invocationOf(parent).thisArg === node);
        }
        let prototype;
        if (isMemberAccessNode(parent) && parent.object === node) {
          const called = isCallShape(test) && test.callee === parent;
          if (called && lookup(parent, family)) return true;
          const key = keyOf(parent);
          if (called && key === (family.endsWith('Map') ? 'set' : 'add') && !slotWritten(parent)) {
            work.set(test, true);
            return true;
          }
          if (key !== 'constructor' && key !== '__proto__') return false;
          prototype = key === '__proto__';
        } else {
          if (!isCallShape(parent)) return false;
          const call = builtinCallees.get(parent);
          const pairing = invocationOf(parent);
          if (pairing.args[0] !== node) return false;
          if ((call?.namespace === 'Object' || call?.namespace === 'Reflect') && call.method === 'getPrototypeOf') prototype = true;
          else {
            const { callee, thisArg } = pairing;
            if (!isMemberAccessNode(callee) || slotWritten(callee)) return false;
            const isPrototype = keyOf(callee) === 'isPrototypeOf';
            if (!isPrototype && !symbolKey(callee, 'hasInstance', 'symbol/has-instance')) return false;
            if (thisArg && nameOf(origin(prototypeOwner(origin(callee.object)))) !== (isPrototype ? 'Object' : 'Function')) return false;
            return observe(thisArg ?? callee.object, isPrototype);
          }
        }
        if (test?.type === 'BinaryExpression' && EQUALITY_OPERATORS.has(test.operator)) {
          return observe(test.left === parent ? test.right : test.left, prototype);
        }
        const call = builtinCallees.get(test);
        return call?.namespace === 'Object' && call.method === 'is'
          && observe(call.args[0] === parent ? call.args[1] : call.args[1] === parent && call.args[0], prototype);
      }
      // Newly reached methods and constructors may lead to another allocation. Publish
      // only after all their terminal uses have been checked, including returned values.
      let closed = connectBorrow(seed);
      if (!needed) continue;
      for (const [read, instance] of work) {
        if (!closed) break;
        if (!instance && native(read)) continue;
        closed = everyUse(read, (node, parent) => accepts(node, parent, instance), node => {
          const peers = byOperand.get(node);
          if (peers) return peers.every(connectBorrow);
          return consumed.has(node) || null;
        }, instance);
      }
      for (const call of calls) pending.delete(call);
      if (closed) for (const [read, instance] of work) if (!instance && !classes.has(read)) retain(patternSites.get(read) ?? read);
    }
  }
  // An effectful realm key reads the original value, even if a declaration, assignment or
  // parameter captured it earlier. Follow only its value sources in the completed census.
  function retainGuardedRealmReads(retain, paths) {
    const seen = new Set();
    const state = { names: new Set(), roots: new Map(), slots: new Map() };
    const work = [];
    const guardIndexes = new Map();
    // A copy tests the same captured Get. Independent reads of the same property can differ.
    function referenceKey({ root, keys }) {
      if (root?.type !== 'Identifier' || keys.includes(null)) return null;
      const values = chainRootValues(aliasInit, root, new Set(), state.roots);
      const origin = values.length === 1 && isMemberAccessNode(values[0]) && !borrowsReceiverSpan(values[0])
        ? nodePositionKey(values[0]) : null;
      return JSON.stringify([origin ?? aliasBindingKey(aliasInit, root.name, aliasReferenceScopes(aliasInit, root)), ...keys]);
    }
    // Only operands whose value is tested can guard a read. A sequence prefix or a call argument cannot.
    function indexTest(index, test) {
      const node = unwrapExpressionChain(test);
      if (!node) return;
      if (node.type === 'LogicalExpression') {
        const fixed = node.operator === '&&' ? false : node.operator === '||' ? true : null;
        if (fixed !== null && [node.left, node.right].some(side => unwrapExpressionChain(side)?.value === fixed)) return;
        indexTest(index, node.left);
        indexTest(index, node.right);
      } else if (node.type === 'UnaryExpression' && node.operator === '!') indexTest(index, node.argument);
      else if (node.type === 'BinaryExpression' && EQUALITY_OPERATORS.has(node.operator)) {
        for (const [operand, other] of [[node.left, node.right], [node.right, node.left]]) {
          const value = unwrapExpressionChain(operand);
          if (isNullLiteralNode(other) || isUndefinedNode(other)) indexTest(index, value);
          else if (value?.operator === 'typeof' && typeof other.value === 'string') indexTest(index, value.argument);
        }
      } else {
        const read = node.type === 'AssignmentExpression' && node.operator === '=' ? node.left : node;
        const key = referenceKey(memberChainKeys(read, memberReadKeyName));
        if (!key) return;
        if (!index.has(key)) index.set(key, { reads: [], next: 0 });
        index.get(key).reads.push(read);
      }
    }
    function keepGuard(host, key, receiver, before) {
      let index = guardIndexes.get(host);
      if (!index) {
        guardIndexes.set(host, index = new Map());
        const body = statementListOf(host);
        if (body) {
          for (const row of body) if (row.type === 'IfStatement'
            && (nodeAlwaysHardExits(row.consequent) || row.alternate && nodeAlwaysHardExits(row.alternate))) indexTest(index, row.test);
        } else indexTest(index, host);
      }
      const group = index.get(key);
      if (!group || before && !provablyPrecedes(group.reads[0], before)) return;
      work.push(receiver);
      for (; group.next < group.reads.length; group.next++) {
        const read = group.reads[group.next];
        if (before && !provablyPrecedes(read, before)) break;
        work.push(read);
      }
    }
    for (const reader of effectfulRealmReaders) {
      for (let member = reader; isMemberAccessNode(member); member = unwrapRuntimeExpr(member.object)) {
        if (member.optional) work.push(member.object);
      }
      if (reader.optional) continue;
      const receiver = unwrapRuntimeExpr(reader.object);
      const key = referenceKey(memberChainKeys(receiver, memberReadKeyName));
      if (!key) continue;
      for (let step = syntheticNodeAncestry(programNode, reader, paths); step?.parentPath; step = step.parentPath) {
        const host = step.parentPath.node;
        if (FUNCTION_LIKE_NODE_TYPES.has(host.type)) break;
        const test = host[SELECTION_TEST_FIELDS[host.type]] ?? (bodyRunsWhileTestHolds(host) && host.test);
        if (test && test !== step.node) keepGuard(test, key, receiver);
        if (statementListOf(host)) keepGuard(host, key, receiver, step.node);
      }
    }
    while (work.length) {
      const node = unwrapRuntimeExpr(work.pop());
      if (!node || seen.has(node)) continue;
      seen.add(node);
      if (isMemberAccessNode(node)) {
        if (escapeStampedName(node, censusResolveKey) === 'self') {
          // A live unbacked realm probe guards its own window-like root. Its selected self is still backed.
          const bases = node.optional && chainRootValues(aliasInit, peelChainRootValue(node.object), new Set(), state.roots);
          const guardedRoot = bases?.length && bases.every(base => proxyHopLacksPureEntry(escapeStampedName(base, censusResolveKey))
            && (isMemberAccessNode(base)
              ? readsOffRealm(programNode, aliasInit, base, state.roots) : classifyRealmReference(base) === 'proven'));
          if (!guardedRoot && !borrowsReceiverSpan(node)) retain(node);
          work.push(node.object);
        }
        work.push(...chainSlotValues(aliasInit, node, state, written).values);
      } else if (node.type === 'Identifier') {
        const slots = new Set();
        work.push(...receiverValues(node, paths, slots));
        for (const slot of slots) if (escapeStampedName(slot, censusResolveKey) === 'self') retain(slot);
      } else {
        const callee = callCallees.get(node);
        work.push(...(callee ? calleeReturnValues(callee) : forwardedValuePositions(node)) ?? []);
      }
    }
  }
  function retainedRealmReads() {
    if (!effectfulRealmReaders && !borrowedCalls) return null;
    const retained = new Set();
    const paths = new Map();
    function retain(node) { retained.add(nodePositionKey(node) ?? node); }
    if (effectfulRealmReaders) retainGuardedRealmReads(retain, paths);
    if (borrowedCalls) retainBorrowedPrototypeReads(retain, paths);
    return retained.size ? node => retained.has(nodePositionKey(node) ?? node) : null;
  }
  // the callees every call of the file invokes, resolved ONCE and only from a result: this
  // reducer's own, or the container census's, which files a binding of a NAMED call through the
  // callee's yielded literal and asks here whichever order the reducers are listed in - every
  // reducer's prepare has run by then, so the mutation roots the invoker proofs read are published.
  // a call that hands its argument straight back IS that argument as a value: the argument leaves
  // exactly where the CALL does, so the question moves onto the call node and every escape
  // position - a throw, a return, an outer argument, a slot write - asks it once, in the result
  let calleeRecords = null;
  function ensureCallees() {
    if (!calleeRecords) {
      decideParameterAccountability();
      calleeRecords = resolveCallees(sharedCallableScope());
      calleesResolved = true;
    }
    return calleeRecords;
  }
  // the written record is finished - the callees resolved, the writes an inert setter swallows dropped, the
  // explicit stores filed, the arguments disposed of, which hands the value canon the calls that pass one
  // straight back (`passthrough`) - and the alias classes drawn from it, once and before any result reads
  // either: every prepare has run by then, which the setter proof reads, and whichever result asks first, the
  // record, the value canon and the classes it reads are the same. the classes take what the walk recorded: a
  // parameter the callee resolution pairs with what its callers pass (`paired`) is no alias they follow
  let walked = false;
  let finalized = false;
  let keptArguments = null;
  function finalize() {
    if (!finalized) {
      // The completed walk includes nested require calls. Without a source entry, no
      // alias can name a pure import; do not expand ordinary bindings to prove it again.
      hasPureImports ??= hasRequireName && callNodes.some(node => pureImportSubpath(requireCallSource(node), packages));
      // Scope chains and their declarations are complete before any reducer publishes its result.
      ALIAS_SCOPE_FACTS.get(aliasInit).bindingKeys = new WeakMap();
      finalized = true;
      walked = true;
      setProgramApplyForwarders(programNode, !!applyForwarders?.size);
      const callableScope = sharedCallableScope();
      const resolvedCallees = ensureCallees();
      discardIgnoredSetterWrites(callableScope);
      // Resolve computed names once imports and lexical bindings are known and iteration actually occurs.
      if (census.arrayIteration) for (const call of callNodes) recordMutatorIteratorStore(call, builtinCallees.get(call));
      if (census.arrayIteration && iteratorStores) {
        const stores = iteratorStores.filter(({ key }) => iteratorReference(key) || key.type === 'Identifier' && aliasInit.has(key.name)
          && readValues(aliasInit, key, new Set(), ALIAS_CHAIN_DEPTH).some(iteratorReference));
        if (stores.length) census.arrayIteratorStores = stores.sort((a, b) => a.site.start - b.site.start);
      }
      fileExplicitStoreWrites(resolvedCallees);
      keptArguments = disposeArguments({ callableScope, resolvedCallees });
      drawAliasClasses(written, aliasInit);
      // the graph is whole from here - the parameter pairings joined it above - so a realm question keeps
      // the root expansions it reads (`readsOffRealm`)
      ALIAS_SCOPE_FACTS.get(aliasInit).realmRoots = new Map();
      // Alias and scope facts are complete now; declaration order cannot change the family.
      // Namespace obligations are monotone; visit each pattern/value pair once, only in this finalization.
      const retainedReads = new Map();
      for (const [pattern, source] of retainedPatterns) stampCtorStaticReadThroughSlot(pattern, source, retainedReads);
    }
    return calleeRecords;
  }
  // Writes share the scoped binding graph with reads. Index literal identities too, so a
  // parameter and its local aliases see the same installed values after the call returns.
  function indexReceiverWrites() {
    const receiverWrites = new Map();
    function fileUnder(target, path, value) {
      let paths = receiverWrites.get(target);
      if (!paths) receiverWrites.set(target, paths = new Map());
      let values = paths.get(path);
      if (!values) paths.set(path, values = []);
      values.push(value);
    }
    // the names and the containers a write lands on through one binding are those of its every write
    const landings = new Map();
    for (const { root, keys, value } of slotWrites) {
      if (!root) continue;
      const owner = aliasBindingKey(aliasInit, root.name, aliasReferenceScopes(aliasInit, root));
      let landing = landings.get(owner);
      if (!landing) {
        const sources = aliasedValues(aliasInit, root, new Set());
        const names = [owner];
        for (const source of sources) if (source.type === 'Identifier') {
          names.push(aliasBindingKey(aliasInit, source.name, aliasReferenceScopes(aliasInit, source)));
        }
        landings.set(owner, landing = { names, containers: censusContainersOf(sources) });
      }
      let { containers } = landing;
      for (const key of keys.slice(0, -1)) {
        if (containers.length > MAX_LAID_OUT_CONTAINERS) break;
        containers = containers.flatMap(node => containerSlotValues(node, key)
          .flatMap(slot => aliasedValues(aliasInit, slot, new Set()))).filter(node => CENSUS_CONTAINER_TYPES.has(node.type));
      }
      const path = JSON.stringify(keys);
      for (const name of landing.names) fileUnder(name, path, value);
      const slotPath = JSON.stringify([keys.at(-1)]);
      if (containers.length > MAX_LAID_OUT_CONTAINERS) fileUnder(ANY_CENSUS_CONTAINER, slotPath, value);
      else for (const container of containers) fileUnder(container, slotPath, value);
    }
    return receiverWrites;
  }
  // An unknown presence key needs the whole family in both flavors. A finite key the claims
  // cannot serve needs that namespace only in pure; global injects its named candidates.
  // A binding's values answer alike within each obligation, so memoize the sinks separately.
  function holdTestedFamilies() {
    const testedBindings = new Map();
    for (const member of presenceTests) {
      const proof = { served: true };
      const keys = censusKeyNames(member.property, 0, false, proof);
      if (preserveRealmReads && (keys === null || optedOutNodes?.has(member.object))) propertyProbes.push([member.object, member.property]);
      if (keys !== null && (keys.length !== 1 || proof.served)) continue;
      const object = unwrapRuntimeExpr(member.object);
      const binding = object?.type === 'Identifier'
        ? aliasBindingKey(aliasInit, object.name, aliasReferenceScopes(aliasInit, object)) : null;
      const names = keys === null ? ctorNames : heldInSlot;
      let tested = testedBindings.get(names);
      if (!tested) testedBindings.set(names, tested = new Set());
      if (tested.has(binding)) continue;
      const values = aliasedValues(aliasInit, member.object, new Set());
      if (binding !== null && !values.includes(object)) tested.add(binding);
      for (const value of values) {
        const name = realmGlobalName(programNode, value);
        if (name && hasNarrowEntry(name)) names.add(name);
        if (keys === null && name && hasStaticDefinitions(name)) {
          globalOnly.add(name);
          unnamedReadNames.add(name);
        }
      }
    }
  }
  // eslint-disable-next-line max-statements -- finalize the shared tables before publishing name and receiver facts
  function result() {
    if (programNode) WRAPPED_WRITE_NAMES.set(programNode, wrappedWriteNames);
    const callees = finalize();
    if (updateTargets.length) {
      const updates = new Map();
      for (const target of updateTargets) {
        const key = aliasBindingKey(aliasInit, target.name, aliasReferenceScopes(aliasInit, target));
        updates.set(key, (updates.get(key) ?? 0) + 1);
      }
      ALIAS_SCOPE_FACTS.get(aliasInit).updatedBindings = updates;
    }
    const kept = keptArguments;
    const receiverWrites = indexReceiverWrites();
    ALIAS_SCOPE_FACTS.get(aliasInit).receiverWrites = receiverWrites;
    fileIterationWrites(callees, receiverWrites);
    keepOpaqueReadSources(kept);
    holdTestedFamilies();
    // a container LITERAL with a slot this pass cannot NAME is read back through a member the pairing
    // could not fold - the very case the held half exists for, and one no slot WRITE files. pure
    // substitutes its minted binding into the named slots and then reads a static off one of them,
    // so the entry it picks there is the last chance to carry that static: the bare `<x>/constructor`
    // installs none and the read answers `undefined` on the floor. only an unnameable slot asks -
    // a literal the pairing folds keeps its narrow entry, which is what makes it worth folding
    const { scopeIds } = ALIAS_SCOPE_FACTS.get(aliasInit);
    const readsThroughKeys = new Set();
    for (const ref of readsThroughRefs) {
      readsThroughKeys.add(aliasBindingKey(aliasInit, ref.name, aliasReferenceScopes(aliasInit, ref) ?? referenceScopes.get(ref)));
    }
    let bareReadKeys;
    let externalBareReadKeys;
    let externalBareReadNames;
    function forEachBareRead(record, skip = null) {
      for (const local of exportedSpecifierLocals) {
        const scopes = referenceScopes.get(local);
        if (declarations.declares(local.name, scopes)) record(local.name, scopes);
      }
      for (const { id, scopes } of exportedDeclBindings) record(id.name, scopes);
      for (const refs of bareReadRefs.values()) for (const ref of refs) {
        if (skip?.has(ref)) continue;
        record(ref.name, aliasReferenceScopes(aliasInit, ref) ?? referenceScopes.get(ref));
      }
    }
    function ensureBareReadKeys() {
      if (bareReadKeys) return bareReadKeys;
      bareReadKeys = new Set();
      forEachBareRead((name, scopes) => bareReadKeys.add(aliasBindingKey(aliasInit, name, scopes)));
      return bareReadKeys;
    }
    function ensureExternalBareReads() {
      if (externalBareReadKeys) return;
      const aliasHopRefs = new WeakSet();
      function markAliasHopValue(root) {
        const stack = [root];
        while (stack.length) {
          const current = unwrapRuntimeExpr(peelReceiverSequenceTail(stack.pop()));
          if (!current) continue;
          if (current.type === 'Identifier') aliasHopRefs.add(current);
          else {
            const arms = selectingValueArms(current);
            if (arms) stack.push(...arms);
          }
        }
      }
      for (const [aliasName, entries] of aliasInit) for (const entry of entries) {
        if (!entry?.value?.type) continue;
        if (entry.target && !declarations.declares(aliasName, referenceScopes.get(entry.target))) continue;
        markAliasHopValue(entry.value);
      }
      externalBareReadKeys = new Set();
      externalBareReadNames = new Set();
      forEachBareRead((name, scopes) => {
        externalBareReadKeys.add(aliasBindingKey(aliasInit, name, scopes));
        externalBareReadNames.add(name);
      }, aliasHopRefs);
    }
    function readsBinding(keysSet, fallback, name, scopes) {
      return scopes ? keysSet.has(aliasBindingKey(aliasInit, name, scopes)) || keysSet.has(name) : fallback.has(name);
    }
    for (const [name, values] of aliasInit) {
      if (!readsThrough.has(name)) continue;
      for (const entry of values) {
        if (entry?.at !== undefined && entry?.at !== null
          && !readsThroughKeys.has(`${ name }\0${ scopeId(scopeIds, entry.at) }`)) continue;
        const literal = unwrapRuntimeExpr(entry?.value ?? entry?.source ?? entry);
        // ... level by level: a member chain reads a nested container's slots the same way
        const levels = CENSUS_CONTAINER_TYPES.has(literal?.type) ? [literal] : [];
        for (const level of levels) {
          if (literalHasUnnameableSlot(level, synthSlotName)) kept.add(level);
          for (const slot of containerSlotNodes(level)) {
            const value = unwrapRuntimeExpr(slot);
            if (CENSUS_CONTAINER_TYPES.has(value?.type)) levels.push(value);
          }
        }
      }
    }
    // ... and the receivers whose VALUE this census cannot enumerate - an undeclared `sink.slot`,
    // a parameter, an import local - hold whatever the outside put there, so a write into one of
    // them lands outside and hands its value out. the accountable ones KEEP it: the walks above
    // reach the written slot wherever the container itself is reachable, and nowhere else. what
    // stays home is asked again below, for the one flavor that cannot read it back
    // The target argument alone observes no stored value. Reuse the collected references
    // once, only for files with explicit stores, to distinguish a later read or handout.
    const observedInstalledTargets = new Set();
    if (slotWrites.some(write => write.installed)) for (const reference of nameUses) {
      if (!installedTargetRefs.has(reference) && !writeTargetRefs.has(reference)) observedInstalledTargets.add(reference.name);
    }
    // ... and a write through an ALIAS lands where the alias points (`var e = module.exports; e.Store = Map`),
    // so it takes the verdict of the name it lands under: outside where a value the binding holds is rooted
    // at the realm, kept where that root, a name of its alias class or a name the value walk passes on its
    // way is read back - a pattern pairing walks past the name of the container a wrapper's slot holds to
    // that container's literal (`const { x: v } = w` with `w = { x: box }` lands on `box`). one answer per
    // binding
    const landings = new Map();
    function aliasWriteLanding(root, name) {
      const key = aliasBindingKey(aliasInit, name, aliasReferenceScopes(aliasInit, root));
      if (landings.has(key)) return landings.get(key);
      // a class name read bare may be the alias hop itself (`const v = box`), which reads no slot
      let landing = aliasWriteNames(written, key, name).some(other => other !== name && readsThrough.has(other)) ? 'kept' : null;
      const passed = new Set();
      for (const value of readValues(aliasInit, root, passed)) {
        // A write through an opaque iteration element can land outside the local binding.
        if (value.iterated) {
          landing = 'outside';
          break;
        }
        const held = runtimeChainRoot(value);
        if (held?.type !== 'Identifier' || held.name === name) continue;
        if (classifyRealmReference(held) === 'proven') {
          landing = 'outside';
          break;
        }
        const heldScopes = aliasReferenceScopes(aliasInit, held);
        if (readsBinding(ensureBareReadKeys(), bareReadRefs, held.name, heldScopes)
          || readsBinding(readsThroughKeys, readsThrough, held.name, heldScopes)) landing = 'kept';
      }
      if (landing === null && passed.size) {
        ensureExternalBareReads();
        if (passed.values().some(each => each !== key && each !== name && (
          each.includes('\0')
            ? readsThroughKeys.has(each) || externalBareReadKeys.has(each)
            : !hasScopedEntry(passed, each) && (readsThrough.has(each) || externalBareReadNames.has(each))
        ))) landing = 'kept';
      }
      landings.set(key, landing);
      return landing;
    }
    for (const { root, name = root.name, value, scopes, defaultValue, host, parameter, installed } of slotWrites) {
      const outside = !declarations.declares(name, scopes);
      const paramIndex = host ? dropLeadingThisParam(host.params ?? []).indexOf(parameter) : -1;
      const landing = root && !outside ? aliasWriteLanding(root, name) : null;
      // A caller can override the default. It supplies a guarded candidate, never a proven constructor.
      if (defaultValue && paramIndex >= 0) {
        const owner = parameterRealmName(value) ?? staticArgumentOwner(value);
        // A default sees the other parameters, even though it cannot see body declarations.
        if (owner && namesOfParameters(host)?.has(runtimeChainRoot(peelCalleeValue(value))?.name) === false) {
          noteStaticArgument(parameter, owner);
        }
      }
      if (paramIndex >= 0 && (defaultValue && closedParameterHosts.has(host)
        || parameterMemberUses(host, paramIndex, referencesArguments(host))?.writesOnly)) kept.add(value);
      else if (outside || landing === 'outside' || (defaultValue && bareReadRefs.has(name))) {
        escaped.add(value);
        // ... a parameter's default is a value a function of this file takes, as an argument is
        if (paramIndex >= 0) unnamedReadSources.push(value);
      } else if (landing === 'kept' || ((!installed || observedInstalledTargets.has(name) || exportedCallableNames.has(name))
        && (readsBinding(ensureBareReadKeys(), bareReadRefs, name, scopes)
          || readsBinding(readsThroughKeys, readsThrough, name, scopes)))) kept.add(value);
    }
    // ... and a NAME no declaration reaches is the realm's slot of that name, the one `globalThis.<name>`
    // names: a write into it hands what it stores out as the member spelling's does, a global's own value
    // copied back into its slot included (`Promise = self.Promise`, `({ Promise } = globalThis)`)
    for (const { target, scopes } of nameWriteTargets) if (!declarations.declares(target.name, scopes)) {
      realmSlotTargets.add(target);
      escaped.add(target);
    }
    // ... while a name an export specifier hands out that no declaration reaches is a type, erased with the
    // export: it hands out nothing
    for (const local of exportedSpecifierLocals) {
      if (!declarations.declares(local.name, referenceScopes.get(local))) escaped.delete(local);
    }
    // ... and so is a binding the top level of a script the realm runs as its own top level declares
    // (`programTopLevelIsRealm`): another script reads it by name, so every value it holds leaves the file as an
    // undeclared name's does
    if (programTopLevelIsRealm(programNode)) for (const { id, scopes } of topLevelNames) {
      referenceScopes.set(id, scopes);
      escaped.add(id);
    }
    // a tag can name a component declared later in the file: the finished binding table decides
    // whether it reads a native global or a local value that pure may already have rewritten
    for (const node of jsxEscaped) {
      if (classifyRealmReference(node) !== 'proven') escaped.add(node);
    }
    // Builtin arguments still expose containers to mutation analysis (including enum keys).
    // Only their constructor-family obligation is suppressed; keep the same scoped walk.
    const builtinState = { names: new Set(), state: { names: new Set(), roots: new Map(), slots: new Map() } };
    for (const node of builtinArguments) stampEscapesFrom(programNode, node, builtinState);
    // the sources of reads the claims do not name are escapes too, walked FIRST as the reads they are - a
    // binding that may hold the realm's value included, as the escape half asks - naming into both halves at
    // once (`unnamedReadChannel`)
    const unnamedRead = unnamedReadChannel(programNode, unnamedReadNames);
    for (const node of unnamedReadSources) stampEscapesFrom(programNode, node, unnamedRead);
    for (const node of escaped) stampEscapesFrom(programNode, node);
    const jsxState = { names: new Set(), roots: new Map(), slots: new Map() };
    for (const node of jsxEscaped) {
      if (classifyRealmReference(node) === 'proven') stampEscapesFrom(programNode, node, { names: globalOnly, state: jsxState });
    }
    // the escapes proper go on naming what usage-GLOBAL owes a family for: that flavor patches the
    // one global slot every read of the name lands on, so a constructor it can still see - one
    // stored in a container of this file - needs nothing extra. usage-PURE mints a BINDING instead,
    // and declines to read a written slot back at all, so the constructor it substitutes there is
    // read through a member the pass never resolves: the bare `<x>/constructor` entry installs no
    // statics, and that read then answers `undefined` where the native answers the member.
    // that half walks into names and a memo of its OWN, never into the shared set - the two bindings
    // list their census reducers in different orders, and an answer that moved with that order would
    // leave one leg narrower than the other.
    const heldState = { names: new Set(), roots: new Map(), slots: new Map() };
    const selectionReads = presenceSelections && {
      inits: new Set([...presenceSelections].map(decl => unwrapRuntimeExpr(decl.init))),
      receivers: new WeakSet(),
      names: new Set(),
    };
    collectHeldReceivers({
      programNode,
      memberReceivers,
      aliasInit,
      guardedAliases,
      guardedKeys: guardedKeySet(),
      heldState,
      heldInSlot,
      selectionReads,
      globalOnly,
      unnamedReadNames,
      kept,
      hasOpaqueIteration: hasOpaqueIteration || (census.arrayIteration && retainedPatterns.length > 0),
      closedParameterHosts,
      referencesArguments,
      opaqueReads,
      restSources,
      restValues,
      propertyProbes,
      importedProbeOwner,
      keyNames: censusKeyNames,
      censusKey: censusResolveKey,
      isOptedOut: optedOutNodes ? node => optedOutNodes.has(node) : null,
    });
    for (const value of kept) {
      stampEscapesFrom(programNode, value, { names: heldInSlot, state: heldState, syntheticNames: true });
    }
    // A scoped decision is only needed when the raw union widened one of these constructors.
    if (presenceSelections) for (const decl of presenceSelections) {
      const { consequent, alternate } = unwrapRuntimeExpr(decl.init);
      const names = [constructorArm(consequent)?.name, constructorArm(alternate)?.name];
      if (names.every(name => !heldInSlot.has(name) && !selectionReads.names.has(name))) presenceSelections.delete(decl);
    }
    // read at QUERY time, when every reducer of this census has stamped: ONE answer object rather
    // than two census fields, since the flavor doing the asking is what picks the half
    return {
      declaresName: declarations.declares,
      heldCtorSelections: presenceSelections,
      selectionReads: selectionReads?.names.size ? {
        receivers: selectionReads.receivers,
        references: Map.groupBy([...nameUses, ...exportedSpecifierLocals], node => node.name),
        written: new Set([...written.keys(), ...aliasInit.keys()]),
      } : null,
      nativeRealmReads: retainedRealmReads(),
      escapedCtorNames: escapedNameAnswer({
        conditionalNames: selectionReads?.names,
        names: ctorNames,
        heldInSlot,
        globalOnly,
        unnamedReadNames,
        handedClasses: census?.handedClasses,
        ownEscapes: census?.handedClasses ? ownEscapedCtorNames(programNode, escaped) : ctorNames,
      }),
    };
  }
  return { visit, result: withContainerProofs(result) };
}

// the plain-alias family of the census (`aliasValues` in the reducer): a name that took ONE value
// this census can follow - a bound name or a member nav with readable keys - stands for that path.
// writes and escapes spelled through it canonicalize onto the path at publish time, so its own
// declaration escapes nothing (`const a = r.w`; `var _r$w = r.w`, the spelling a destructure lowering
// ahead of this plugin leaves) and the receiver walk keeps descending the literal for a read
// through it. Later values remain alternatives: an opaque replacement does not mutate a prior
// source, while writes and hand-outs through the alias still reach every known candidate.
const ALIAS_CHAIN_DEPTH = 64;
// how many paths one name may stand for at once: a selection of selections multiplies, and past this
// the frontier stops following rather than squaring
const ALIAS_FRONTIER_WIDTH = 64;

// the container literal a nav rooted at ONE names (`({ h: { g: globalThis } }).h` -> `{ g: globalThis }`),
// or null where the descent leaves the shapes this census indexes. the write-side twin of the reader
// walk's literal-rooted fold: a binding initialized this way holds a container exactly as a bare
// literal does, and only a binding DECLARED a container here keeps its slot writes at publish time -
// without it pure went on rewriting a read whose slot the source had already replaced. an ambiguous
// descent (a spread that may redefine the slot hands the container back whole) names no single
// literal and is left to the alias family, as it was before
function literalRootedContainer(value) {
  const { root, keys } = memberChainKeys(value);
  if (!keys.length || keys.includes(null) || !CENSUS_CONTAINER_TYPES.has(root?.type)) return null;
  let level = [root];
  for (const key of keys) level = level.flatMap(container => containerSlotValues(container, key));
  return level.length === 1 && level[0] !== root && CENSUS_CONTAINER_TYPES.has(level[0]?.type) ? level[0] : null;
}

// does the argument land in a DESTRUCTURING parameter whose whole value is read through named
// slots? inline callees let the pattern pairer own those slots; named callees also need an injection
// proof before narrowing. a REST or plain-identifier parameter holds the value, and an `arguments`
// reference anywhere under the callee reaches the whole argument past every pattern
function paramSelectsTheValue(callee, paramIndex, referencesArguments = referencesArgumentsObject(callee), branchKeys = false) {
  // a PARAMETER LIST distinguishes a resolved function value from an unresolved callee without
  // keeping another node-type list beside the function-value resolver
  if (!callee?.params) return false;
  const param = dropLeadingThisParam(callee.params)[paramIndex];
  const bound = param?.type === 'AssignmentPattern' ? param.left : param;
  return isDestructurePattern(bound) && patternNamesEverySlot(bound, branchKeys) && !referencesArguments;
}

// A missing parameter or a value discarded before its first read carries no constructor family.
// Parameter defaults and arguments can still expose it before the body starts.
function paramDropsTheValue(callee, paramIndex, referencesArguments = referencesArgumentsObject(callee)) {
  if (!callee?.body || referencesArguments) return false;
  const params = dropLeadingThisParam(callee.params ?? []);
  if (params.some((param, index) => index <= paramIndex && param.type === 'RestElement')) return false;
  const param = params[paramIndex];
  if (param === undefined) return !!callee.params;
  const bound = param?.type === 'AssignmentPattern' ? param.left : param;
  if (bound?.type !== 'Identifier'
    || params.some((other, index) => index !== paramIndex && identifierReferencedInSubtree(other, bound.name))) return false;
  // Only an unconditional leading overwrite can discard the incoming value. Keep evaluation
  // order explicit; the generic AST child order is not the order of assignments or call bodies.
  // Statement lists with declarations or control flow stay conservative, including hoisted closures.
  const pending = [callee.body];
  while (pending.length) {
    const node = unwrapRuntimeExpr(pending.pop());
    if (node?.type === 'ReturnStatement' || node?.type === 'ThrowStatement') return false;
    if (!identifierReferencedInSubtree(node, bound.name)) continue;
    switch (node.type) {
      case 'BlockStatement':
        if (node.body.some(stmt => stmt.type !== 'ExpressionStatement' && stmt.type !== 'ReturnStatement')) return false;
        pending.push(...node.body.toReversed());
        break;
      case 'ExpressionStatement':
        pending.push(node.expression);
        break;
      case 'SequenceExpression':
        pending.push(...node.expressions.toReversed());
        break;
      case 'AssignmentExpression': {
        if (node.operator !== '=') return false;
        const left = unwrapRuntimeExpr(node.left);
        if (left.type === 'Identifier' && left.name === bound.name) {
          return !identifierReferencedInSubtree(node.right, bound.name);
        }
        if (!isMemberAccessNode(left)) return false;
        pending.push(node.right, left);
        break;
      }
      case 'MemberExpression': case 'OptionalMemberExpression':
        if (spineHasOptionalHop(node)) return false;
        if (node.computed) pending.push(node.property);
        pending.push(node.object);
        break;
      case 'UpdateExpression': pending.push(node.argument); break;
      case 'CallExpression': {
        if (node.optional || node.arguments.length) return false;
        const invoked = unwrapRuntimeExpr(node.callee);
        if (!FUNCTION_LIKE_NODE_TYPES.has(invoked?.type) || invoked.params.length
          || invoked.async || invoked.generator || invoked.id?.name === bound.name) return false;
        pending.push(invoked.body);
        break;
      }
      default: return false;
    }
  }
  return true;
}

// Named member reads and writes keep the receiver local. Record its read keys separately:
// writes still owe mutation tracking, while reads need a proven source before the family can
// narrow. Mixed reads/writes, unknown keys, other defaults referencing it and closures stay opaque.
// A retained-return summary additionally admits decoded mutators and records stores in order.
// eslint-disable-next-line max-statements -- read census and definite stores share the parameter-use proof
function parameterMemberUses(callee, paramIndex, referencesArguments, collectReads = false, collectWrites = false, writeContext = null) {
  if (!callee?.body || referencesArguments) return null;
  const params = dropLeadingThisParam(callee.params ?? []);
  if (params.some((param, index) => index <= paramIndex && param.type === 'RestElement')) return null;
  const bound = patternSlotTarget(params[paramIndex]);
  if (bound?.type !== 'Identifier'
    || params.some((param, index) => index !== paramIndex && identifierReferencedInSubtree(param, bound.name))) return null;
  // A kept call on an own object can prove its direct writes. This summary assumes a
  // truthy parameter, accepts no deferred work or unrelated effects, and keeps all writes.
  if (collectWrites && (callee.async || callee.generator || params.some(param => param.type !== 'Identifier'))) return null;
  const pending = [{ node: callee.body }];
  let written = false;
  const readKeys = new Set();
  const writes = collectWrites ? [] : null;
  while (pending.length) {
    const { node: raw, parent, grandparent } = pending.pop();
    const node = unwrapRuntimeExpr(raw);
    if (collectWrites) {
      if (node.type === 'BlockStatement' || node.type === 'ExpressionStatement') {
        for (const child of node.type === 'BlockStatement' ? node.body.toReversed() : [node.expression]) pending.push({ node: child });
        continue;
      }
      if (writeContext && node.type === 'VariableDeclaration' && writeContext.aliasDeclaration(node)) continue;
      if (node.type === 'IfStatement' && unwrapRuntimeExpr(node.test)?.type === 'Identifier'
        && unwrapRuntimeExpr(node.test).name === bound.name) {
        pending.push({ node: node.consequent });
        continue;
      }
      if (node.type === 'ReturnStatement') {
        const returned = unwrapRuntimeExpr(node.argument);
        if (node !== callee.body.body?.at(-1) || (writeContext
          ? returned?.type !== 'Identifier' || returned.name !== bound.name
          : returned && !isQuietLiteralOperand(returned)
            && !(FN_NODE_TYPES.has(returned.type) && !identifierReferencedInSubtree(returned, bound.name)))) return null;
        continue;
      }
      if (writeContext && node.type === 'CallExpression') {
        const entries = writeContext.callWrites(node);
        if (!entries || entries.some(entry => unwrapRuntimeExpr(entry.targetNode)?.type !== 'Identifier'
          || unwrapRuntimeExpr(entry.targetNode).name !== bound.name
          || entry.value.type !== 'Identifier' || params.some(param => param.name === entry.value.name))) return null;
        for (const entry of entries) writes.push({ ...entry, node });
        written = true;
        continue;
      }
      if (node.type === 'EmptyStatement' || isQuietLiteralOperand(node)) continue;
      if (node.type !== 'AssignmentExpression') return null;
    }
    if (!identifierReferencedInSubtree(node, bound.name)) {
      if (collectWrites) return null;
      continue;
    }
    if (node.type === 'AssignmentExpression' && node.operator === '=') {
      const target = unwrapRuntimeExpr(node.left);
      const receiver = isMemberAccessNode(target) && unwrapRuntimeExpr(target.object);
      const key = receiver && (memberKeyName(target) ?? (target.computed ? computedKeyStaticName(target.property) : null));
      if (receiver?.type === 'Identifier' && receiver.name === bound.name && key !== null
        && !spineHasOptionalHop(target) && !identifierReferencedInSubtree(node.right, bound.name)
        && (!target.computed || !identifierReferencedInSubtree(target.property, bound.name))) {
        if (collectWrites) {
          const value = unwrapRuntimeExpr(node.right);
          if ((value?.type === 'Identifier' ? params.some(param => param.name === value.name)
            : writeContext || !PRIMITIVE_LITERAL_TYPES.has(value?.type)
              && !(value?.type === 'ObjectExpression' && !value.properties.length))
            || target.computed && !isQuietLiteralOperand(target.property)) return null;
          writes.push({ key, node, value });
        }
        written = true;
        continue;
      }
    }
    if (isMemberAccessNode(node) && unwrapRuntimeExpr(node.object)?.type === 'Identifier'
      && unwrapRuntimeExpr(node.object).name === bound.name) {
      if (!collectReads || isMemberMutationContext(raw, parent, grandparent)) return null;
      const key = node.computed ? computedKeyStaticName(node.property) : memberKeyName(node);
      if (key === null || node.computed && identifierReferencedInSubtree(node.property, bound.name)) return null;
      readKeys.add(key);
      continue;
    }
    // A bare condition observes truthiness without exposing or replacing the parameter.
    if (node.type === 'Identifier' && parent?.type === 'IfStatement'
      && unwrapRuntimeExpr(parent.test) === node) continue;
    if (node.type === 'Identifier' || isLocalCallableValue(node)) return null;
    walkAstChildren(node, child => pending.push({ node: child, parent: node, grandparent: parent }));
  }
  return written && readKeys.size ? null : { writesOnly: written, readKeys, ...collectWrites ? { writes } : {} };
}

// the VALUE a callee position stands on, through the layers that hand one on: the transparent
// wrappers, and a SEQUENCE, whose tail IS the callee (`(0, fn)(x)` calls `fn`). reading the sequence
// itself as the callee answered "no function here" for a call that reaches the same body as its bare
// twin, and the argument then read as handed out of the file
function peelCalleeValue(node) {
  let cur = unwrapRuntimeExpr(node);
  while (cur?.type === 'SequenceExpression') cur = unwrapRuntimeExpr(cur.expressions.at(-1));
  return cur;
}

// the bindings a name's recorded constructs stand in, resolved once per entry list and declaration index: the owner
// each entry binds or writes in (`of`, by entry index) and, per owner, the entries it holds. without an index the
// chain is unknown, and every entry stands in the one unknown owner. every call of the name asks it, so resolved per
// call it cost the square of a name written as often as it is called
const LOCAL_CALLABLE_OWNERS = new WeakMap();
function localCallableOwners(name, entries, declarations) {
  let byIndex = LOCAL_CALLABLE_OWNERS.get(entries);
  if (!byIndex) LOCAL_CALLABLE_OWNERS.set(entries, byIndex = new Map());
  let owners = byIndex.get(declarations);
  if (owners?.length !== entries.length) {
    owners = { length: entries.length, of: [], bindings: new Map() };
    for (const entry of entries) {
      const at = !declarations ? undefined : entry.scope !== undefined ? entry.scope : declarations.resolve(name, entry.scopes);
      owners.of.push(at);
      const binding = owners.bindings.get(at);
      if (binding) binding.entries.push(entry);
      else owners.bindings.set(at, { entries: [entry] });
    }
    byIndex.set(declarations, owners);
  }
  return owners;
}

// the ONE construct a name stands on from a scope chain: the binding that chain reaches, among the
// bindings of the name this file records - two functions of one name in separate scopes answer
// separately, and a name bound or assigned twice in the scope the chain reaches answers nothing - an
// entry spelling no construct included (`let f = make(); f = function () {}` may call what `make`
// returned), save one a call cannot reach (`let f; f = function () {}`). without facts the chain is
// unknown and only a single binding of the name may answer. A caller that already resolved the
// declaration can supply its owner, including `null` for a file-level binding.
function localCallableOf(name, scopes, localCallables, scopeFacts, owner) {
  const entries = localCallables.get(name);
  if (!entries) return null;
  const declarations = scopeFacts?.declarations ?? null;
  if (owner === undefined) owner = declarations ? declarations.resolve(name, scopes ?? []) : undefined;
  const binding = localCallableOwners(name, entries, declarations).bindings.get(owner);
  if (!binding) return null;
  // a call cannot reach no value or a primitive (`let f;`, `f = null`): it throws there instead. asked of a binding
  // with several entries alone - one entry answers alike either way
  binding.called ??= binding.entries.length === 1 ? binding.entries
    : binding.entries.filter(({ value, held }) => value !== null || !!held && !isSlotlessValue(held));
  return binding.called.length === 1 ? binding.called[0].value : null;
}

// the function ONE member write installs under a function or class owner's key, or null - none over a
// static the class body defines, which the write replaces only from where it runs
function ownerMethodWrite(name, binding, container, member, scopeFacts) {
  if (!FUNCTION_LIKE_NODE_TYPES.has(container?.type) && !CLASS_NODE_TYPES.has(container?.type)) return null;
  const key = memberKeyName(member);
  if (key === null) return null;
  // ... filed under the owner's own name: the callees resolve before the alias classes are drawn (`finalize`)
  const writes = writtenSlotValues(scopeFacts.written, name, JSON.stringify([key]));
  const installed = writes.length === 1 ? unwrapRuntimeExpr(installedWriteValue(writes[0])) : null;
  if (!FUNCTION_LIKE_NODE_TYPES.has(installed?.type) || !scopeFacts.openedOnlyByWrites?.(name, binding)) return null;
  return CLASS_NODE_TYPES.has(container.type) && classStaticSlotMember(container, key) !== null ? null : installed;
}

// the owner a value stands for: itself, or where it is a name holding another owner's binding (`const A = K`),
// that binding's, with the `links` - name and binding - it passes, whatever opens one opening the owner too.
// asked once per value, as every member read of the alias asks
function heldOwner(value, scopeFacts) {
  if (scopeFacts.heldOwners.has(value)) return scopeFacts.heldOwners.get(value);
  const links = [];
  let owner = value;
  let unbound;
  for (let hops = 0; owner?.type === 'Identifier' && hops < ALIAS_CHAIN_DEPTH; hops++) {
    const scopes = scopeFacts.referenceScopes.get(owner) ?? [];
    const held = scopeFacts.declarations.resolve(owner.name, scopes);
    if (held === undefined) {
      unbound = owner;
      owner = null;
      break;
    }
    links.push([owner.name, held]);
    const heldValues = aliasEntriesInScope(scopeFacts.aliases, owner.name, scopes, held);
    owner = heldValues.length === 1 ? unwrapRuntimeExpr(heldValues[0].value) : null;
  }
  const answer = { owner, links, unbound };
  scopeFacts.heldOwners.set(value, answer);
  return answer;
}

// Read a closed literal's slot backwards through straight-line indexed stores and reverse().
// Any intervening operation that could have exposed or resized the array ends the exact proof.
function storedArraySlotAt(array, receiver, index, statement, program, scope) {
  if (receiver.type !== 'Identifier' || index === null || index >= array.elements.length) return null;
  const { elements } = array;
  const body = statementListOf(statement.parentPath?.node);
  if (!body || elements.some(value => value?.type === 'SpreadElement')) return null;
  function isReceiver(node) {
    const ref = unwrapRuntimeExpr(node);
    return ref?.type === 'Identifier' && (scope ? heldOwner(ref, scope).owner === array : ref.name === receiver.name);
  }
  const selected = new Map();
  let reversed = false;
  const start = childSpanOwnerIndex(body, statement.node);
  if (start < 0) return null;
  for (let at = start - 1; at >= 0 && start - at <= ALIAS_CHAIN_DEPTH; at--) {
    const item = body[at];
    if (item.type === 'EmptyStatement' || item?.type === 'FunctionDeclaration') continue;
    if (item.type === 'VariableDeclaration' && unwrapRuntimeExpr(item.declarations.at(-1)?.init) === array) {
      if (index !== undefined) return [selected.get(index) ?? elements[reversed ? elements.length - 1 - index : index]];
      const result = reversed ? elements.toReversed() : elements.slice();
      for (const [slot, value] of selected) result[slot] = value;
      return result;
    }
    if (item.type === 'VariableDeclaration' && item.kind !== 'var'
      && item.declarations.every(({ id, init }) => id.type === 'Identifier'
        && (!callArgumentMayBeObserved(init) || scope && isReceiver(init)))) continue;
    const expression = unwrapRuntimeExpr(item.expression);
    const access = unwrapRuntimeExpr(expression?.operator === '=' ? expression.left : expression?.callee);
    if (!isMemberAccessNode(access) || !isReceiver(access.object)) return null;
    const key = memberKeyName(access);
    if (expression.type === 'AssignmentExpression') {
      const slot = canonicalArrayIndex(key);
      const value = unwrapRuntimeExpr(expression.right);
      if (slot === null || !elements[slot] || !(FN_NODE_TYPES.has(value.type) || value.type === 'Identifier'
        || isQuietLiteralOperand(value) || value.type === 'ObjectExpression' && !value.properties.length)) return null;
      const atRead = reversed ? elements.length - 1 - slot : slot;
      if (!selected.has(atRead)) selected.set(atRead, expression.right);
    } else if (isCallShape(expression) && key === 'reverse' && !expression.arguments.length
      && !RECORDED_MUTATION_ROOTS.get(program)?.names.has('Array.prototype')) {
      reversed = !reversed;
    } else return null;
  }
  return null;
}

// A straight-line break bounds the observed prefix. A saved array can have an
// indexed store or reverse between its declaration and its first iteration.
function mutationLoopElements(loop, ctx) {
  const { node } = loop;
  const source = peelToBareExpr(node.right);
  const local = { ...ctx, path: loop, scope: loop.scope };
  const array = followConstLiteralAlias(source, local);
  const elements = arrayLiteralIterableElements(array);
  if (!elements) return null;
  const body = statementListOf(node.body) ?? [node.body];
  const stop = body.findIndex(statement => statement.type !== 'ExpressionStatement' && statement.type !== 'EmptyStatement');
  const firstOnly = body[stop]?.type === 'BreakStatement' && !body[stop].label;
  function operandContext(value) { return movedOperandContext(local, value); }
  const iterator = visibleIteratorOperands(source, array, local);
  if (iterator && !iterator.complete) {
    if (!iterator.nextOnly) return { unknownElements: true };
    if (source.type === 'Identifier') {
      const options = { loop: firstOnly ? null : node };
      const { operands } = storedArrayOperands(source, array, elements, local, operandContext, options);
      return { unknownElements: true, elements: operands };
    }
    return { unknownElements: true, elements };
  }
  if (iterator?.alternatives.length) {
    const choices = iterator.definite ? [] : elements.slice();
    for (const yielded of iterator.alternatives) choices.push(...firstOnly ? yielded.slice(0, 1) : yielded);
    return choices;
  }
  if (source.type === 'Identifier') {
    const known = storedArraySlotAt(array, source, firstOnly ? 0 : undefined, loop, ctx.programNode);
    if (known && firstOnly) return known;
    const options = { loop: firstOnly ? null : node, skipIteratorSites: iterator?.ownSites };
    const { operands, changed, open, loopWrite } = storedArrayOperands(source, array, elements, local, operandContext, options);
    if (known && !loopWrite) return known;
    if (open) return { unknownElements: true, elements: operands };
    if (changed) return operands;
  }
  return firstOnly && (array === source || literalIsFreshAtRead(source, array, local)) ? elements.slice(0, 1) : elements;
}

function statementExits(statement) {
  const test = statement.type === 'IfStatement' ? guardLiteralValue(unwrapRuntimeExpr(statement.test)) : undefined;
  const taken = test === undefined ? statement : test ? statement.consequent : statement.alternate;
  return !!taken && nodeAlwaysHardExits(taken);
}

function inertStatement(item) {
  return item.type === 'EmptyStatement' || item.type === 'ExpressionStatement' && performsNothing(item.expression);
}

function inertFunction(fn) {
  if (!FN_NODE_TYPES.has(fn?.type) || fn.params.length) return false;
  const { body } = fn;
  return body.type === 'BlockStatement' ? body.body.every(item => inertStatement(item)
    || item.type === 'ReturnStatement' && (!item.argument || performsNothing(item.argument))) : performsNothing(body);
}

// A fresh method can acquire its own invoker before its first call. No intervening statement
// may expose the literal, replace the method or restore the inherited invoker.
function ownBorrowSkipsMethod(call, path, donor, target, fn) {
  const callee = unwrapRuntimeExpr(call.callee);
  if (!FUNCTION_LIKE_NODE_TYPES.has(fn.type) || !isMemberAccessNode(callee) || unwrapRuntimeExpr(callee.object) !== target
    || target.object.type !== 'Identifier' || memberKeyName(target) === null
    || !['call', 'apply'].includes(memberKeyName(callee))) return false;
  const statement = path?.parentPath;
  if (statement?.node.expression !== call) return false;
  const list = statementListOf(statement.parentPath?.node);
  let pos = list && childSpanOwnerIndex(list, statement.node);
  function previousStatement() {
    while (pos > 0) {
      const item = list[--pos];
      if (!inertStatement(item)) return item;
    }
    return null;
  }
  const write = previousStatement()?.expression;
  if (write?.type !== 'AssignmentExpression' || write.operator !== '=' || !inertFunction(write.right)
    || !isMemberAccessNode(write.left)) return false;
  const declaration = previousStatement()?.declarations?.at(-1);
  const method = unwrapRuntimeExpr(write.left.object);
  return declaration?.init === donor && declaration.id.name === target.object.name
    && memberKeyName(write.left) === memberKeyName(callee) && isMemberAccessNode(method)
    && method.object.type === 'Identifier' && method.object.name === target.object.name
    && memberKeyName(method) === memberKeyName(target);
}

// A literal guard can rule out a call before the scoped adapter is available. A selection's
// test still executes, and a do-while body executes once even when its test is false.
function literalGuardSkips(path, valueOf = guardLiteralValue, stop = null) {
  for (let step = path; step?.parentPath && step.node !== stop; step = step.parentPath) {
    const host = step.parentPath.node;
    const test = unwrapRuntimeExpr(host[SELECTION_TEST_FIELDS[host.type]] ?? (bodyRunsWhileTestHolds(host) && host.test));
    const value = valueOf(test);
    if (value === undefined) continue;
    if (host.type === 'LogicalExpression') {
      const skipsRight = host.operator === '??' ? value !== null : value ? host.operator === '||' : host.operator === '&&';
      if (host.right === step.node && skipsRight) return true;
    } else if ((value ? host.alternate : host.consequent ?? host.body) === step.node) return true;
  }
  return false;
}

// One straight-line method that stores a data value on its dynamic receiver.
function literalMethodStores(fn, getter = false) {
  if (!FUNCTION_LIKE_NODE_TYPES.has(fn?.type) || fn.params.length) return null;
  const body = fn.body?.body;
  const tail = body?.[1];
  const exact = body?.length === 1 || body?.length === 2 && tail.type === 'ReturnStatement'
    && (!tail.argument || isQuietLiteralOperand(tail.argument));
  let stores;
  if (body && (exact || getter)) for (const statement of body) {
    const store = statement.expression;
    const target = store?.type === 'AssignmentExpression' && store.operator === '=' && unwrapRuntimeExpr(store.left);
    const key = isMemberAccessNode(target) && target.object.type === 'ThisExpression' ? memberKeyName(target) : null;
    if (key !== null && key !== '__proto__' && (PRIMITIVE_LITERAL_TYPES.has(store.right.type) || FN_NODE_TYPES.has(store.right.type))) {
      (stores ??= []).push({ key, value: store.right, exact });
    }
  }
  return stores;
}

// Collect the slots a literal's invoked methods can change through this. An opaque method can
// replace any slot. A plain data store on this can only replace the named slot on an ordinary literal.
function literalMethodWrites(container, scopeFacts) {
  const writes = new Map();
  let plain;
  for (const prop of container.properties) {
    const getter = prop.kind === 'get';
    const values = getter ? [...memberSlotValues(prop), prop.value ?? prop] : memberSlotValues(prop);
    const seen = new Set();
    let unique = values.length === 1;
    let uses;
    function collect(value) {
      if (!value || seen.has(value) || isSlotlessValue(value)) return false;
      seen.add(value);
      if (scopeFacts.exposedThis.has(value)) return true;
      if (FUNCTION_LIKE_NODE_TYPES.has(value.type) && !scopeFacts.thisReaders.has(value)) return false;
      const sourceKey = foldedPropertyKeyName(prop);
      if (!(uses ??= scopeFacts.literalMethodUses(container, sourceKey, getter))) {
        values.length = 0;
        return false;
      }
      if (value.type === 'Identifier') {
        const { owner } = heldOwner(value, scopeFacts);
        if (!owner) return true;
        values.push(owner);
      } else if (isCallShape(value) || value.type === 'NewExpression') {
        const target = peelCalleeValue(censusCallPairing(value).callee);
        const fn = target?.type === 'Identifier' ? heldOwner(target, scopeFacts).owner : target;
        if (!FUNCTION_LIKE_NODE_TYPES.has(fn?.type)) return true;
        if (!fn.async && !fn.generator) {
          const returned = calleeReturnValues(fn);
          unique &&= returned.length === 1 && (fn.body.type !== 'BlockStatement'
            || fn.body.body.at(-1)?.argument === returned[0] && calleeReturnStatements(fn).length === 1);
          values.push(...returned);
        }
      } else if (FUNCTION_LIKE_NODE_TYPES.has(value.type)) {
        const stores = literalMethodStores(value, getter);
        if (!stores) return true;
        for (const { key, value: installed, exact } of stores) {
          if (!exact) writes.set(null, true);
          if (!(plain ??= !literalHasUnnameableSlot(container))) {
            const slot = objectLiteralSlotMember(container, key, null, scopeFacts.literalSlotMembers);
            if (!slot || slot.kind === 'get' || slot.kind === 'set') {
              writes.set(null, true);
              continue;
            }
          }
          // A single straight-line installer selected before this call supplies its actual replacement.
          // Several installers, an accessor, or an unreadable call key leave the original method possible.
          const change = writes.get(key);
          if (change) {
            if (!getter || sourceKey !== change.sourceKey) change.calls = null;
            change.values.push(installed);
          } else {
            const fixed = unique && !value.generator && !getter;
            let calls = Array.isArray(uses) && key !== sourceKey && (fixed || getter)
            && objectLiteralSlotMember(container, sourceKey, null, scopeFacts.literalSlotMembers) === prop && uses;
            // If the first Get dominates every other Get, checking its order also covers those later sites.
            if (getter && calls?.length > 1) {
              const first = [calls[0]];
              calls = calls.every(site => site === first[0] || reassignmentDominatesUsage({
                reassignmentNodes: first,
                usagePath: scopeFacts.sourcePath(site),
                beforeNode: site,
              })) ? first : calls;
            }
            writes.set(key, { calls, fixed, values: [installed], sourceKey });
          }
        }
      } else if (value.type !== 'ObjectExpression' && value.type !== 'ArrayExpression') return true;
      return false;
    }
    // An opaque method can replace any slot. Keep other known writers, even alternative factory returns.
    while (values.length) if (collect(peelCalleeValue(values.pop()))) writes.set(null, true);
  }
  return writes;
}

// the ONE member a call through a fixed owner's key reaches: an object literal's own property, or a
// class's own static (`classStaticCallSlot`). an owner reaching itself past its binding has no fixed
// callee: a method can release or replace a property through its own `this`, even where the literal's
// name occurs only in calls, and so can a class's static context (`classReachesItselfUnnamed`) - asked
// once per owner (`containerThis`). a static the class only INHERITS is its heritage's own (`class S extends
// K {}`), reached through that binding, whose name and binding join the `chain` a write to any of them refuses
function ownerCallSlot(container, member, scopeFacts, chain, depth = 0) {
  const isClass = CLASS_NODE_TYPES.has(container?.type);
  if (!isClass && container?.type !== 'ObjectExpression') return null;
  const selfReads = scopeFacts.containerThis;
  let readsSelf = selfReads.get(container);
  if (readsSelf === undefined) {
    readsSelf = isClass ? classReachesItselfUnnamed(container) : literalMethodWrites(container, scopeFacts);
    selfReads.set(container, readsSelf);
  }
  const privateKey = privateNameSpelling(member.property);
  const key = privateKey ?? memberKeyName(member);
  const opaque = !isClass && readsSelf.has(null);
  if (readsSelf === true || !isClass && (opaque || readsSelf.has(key))) {
    if (isClass) return null;
    const change = readsSelf.get(key);
    let original = false;
    if (change?.calls && !readsSelf.has(change.sourceKey) && !writesPastCeiling(change.calls)) {
      const path = scopeFacts.sourcePath(member);
      if (!opaque && change.fixed && reassignmentDominatesUsage({
        reassignmentNodes: change.calls,
        usagePath: path,
        beforeNode: member,
      })) {
        return change.values[0];
      }
      // A getter Get can rule out a replacement before the method is selected, including inside a single call.
      const owner = !change.fixed && findNearestVarScopeOwner(scopeFacts.sourcePath(container));
      const bindingScopeNode = owner?.node ?? rootProgramOf(path);
      original = noReassignmentReachesUsage({ reassignmentNodes: change.calls, usagePath: path, bindingScopeNode })
        || !change.fixed && change.calls.every(site => scopeFacts.getterWaitsForResume(site, path));
    }
    if (!original || opaque) {
      scopeFacts.replaceableMethods.set(member, !original && change?.values || []);
      return null;
    }
  }
  const heritage = isClass && privateKey === null && key !== null
    && classStaticSlotMember(container, key) === null && depth < ALIAS_CHAIN_DEPTH
    && classStaticsCallable(container) ? unwrapRuntimeExpr(container.superClass) : null;
  if (heritage?.type === 'Identifier') {
    const held = heldOwner(heritage, scopeFacts);
    chain.push(...held.links);
    return held.links.some(([name, link]) => scopeFacts.openedByWrite(name, link)) ? null
      : ownerCallSlot(held.owner, member, scopeFacts, chain, depth + 1);
  }
  if (isClass) return classStaticCallSlot(container, key, privateKey !== null);
  if (key === null) return null;
  const slot = findObjectKeyBeforeSpread(container.properties, prop => {
    const name = foldedPropertyKeyName(prop);
    return name === key || name === null;
  }, key);
  return slot && foldedPropertyKeyName(slot) === key && slot.kind !== 'get' && slot.kind !== 'set' ? slot : null;
}

// Resolve a local callee through scoped aliases and fixed object methods. Cache each suffix,
// including refusals, while keeping each member's selected value in its own owner's scope. every
// question about the owner of a method is asked of the BINDING the owner resolves to, never of the
// name: a namesake in another scope opens nothing here, and a shadow without values owns no method
function calleeFunctionOf(calleeNode, localCallables, scopeFacts = null) {
  let cur = peelCalleeValue(calleeNode);
  if (scopeFacts?.calleeValues.has(cur)) return scopeFacts.calleeValues.get(cur);
  if (FUNCTION_LIKE_NODE_TYPES.has(cur?.type)) return cur;
  if (cur?.type !== 'Identifier' && cur?.type !== 'Super' && !isMemberAccessNode(cur)) {
    return CLASS_NODE_TYPES.has(cur?.type) ? classConstructorFunction(cur) : null;
  }
  const seen = new Map();
  const classChains = [];
  function finish(callee) {
    for (const [node, memberValue] of seen) {
      scopeFacts?.calleeValues.set(node, callee);
      if (!scopeFacts || !isMemberAccessNode(node)) continue;
      const key = nodePositionKey(node) ?? node;
      if (callee && memberValue) scopeFacts.memberCallees.set(key, memberValue);
      else scopeFacts.memberCallees.delete(key);
    }
    if (callee && classChains.length) {
      const chains = scopeFacts.classStaticChains;
      chains.set(callee, [...chains.get(callee) ?? [], ...classChains]);
    }
    return callee;
  }
  if (cur?.type === 'Super') {
    const owner = scopeFacts?.referenceScopes.get(cur)?.findLast(scope => CLASS_NODE_TYPES.has(scope.type));
    if (!owner || !owner.id || scopeFacts.nonCalleeNameUses.has(owner.id.name) || scopeFacts.callablePropertyWrites.has(owner.id.name)
      || localCallableOf(owner.id.name, scopeFacts.referenceScopes.get(cur), localCallables, scopeFacts) !== owner) return finish(null);
    cur = peelCalleeValue(owner.superClass);
  }
  while (cur?.type === 'Identifier' || isMemberAccessNode(cur)) {
    if (scopeFacts?.calleeValues.has(cur)) return finish(scopeFacts.calleeValues.get(cur));
    if (seen.has(cur)) return finish(null);
    seen.set(cur, null);
    if (cur.type === 'Identifier') {
      if (!localCallables.has(cur.name)) return finish(null);
      const scopes = scopeFacts?.referenceScopes.get(cur) ?? [];
      const owner = scopeFacts?.declarations.resolve(cur.name, scopes);
      if (scopeFacts && owner === undefined) return finish(null);
      cur = peelCalleeValue(localCallableOf(cur.name, scopes, localCallables, scopeFacts, owner));
      continue;
    }
    const owner = unwrapRuntimeExpr(cur.object);
    if (owner?.type !== 'Identifier' || !localCallables.has(owner.name) || !scopeFacts) return finish(null);
    // the BINDING the owner spells, never its name: a namesake read bare, written or destructured
    // in another scope says nothing about this literal, and a binding without values (a parameter
    // shadowing the literal) owns no entry, so the read resolves to no method at all
    const ownerScopes = scopeFacts.referenceScopes.get(owner) ?? [];
    const binding = scopeFacts.declarations.resolve(owner.name, ownerScopes);
    if (binding === undefined) return finish(null);
    const values = aliasEntriesInScope(scopeFacts.aliases, owner.name, ownerScopes, binding);
    const value = values.length === 1 ? unwrapRuntimeExpr(values[0].value) : null;
    if (!value) return finish(null);
    // a FUNCTION or class owner holds no literal slot, but ONE write installing a function under the
    // key (`function Holder() {} Holder.make = function () {}`) is the method the read names, where
    // nothing but member writes opens the owner
    const methodWrite = ownerMethodWrite(owner.name, binding, value, cur, scopeFacts);
    if (methodWrite) {
      seen.set(cur, methodWrite);
      cur = methodWrite;
      continue;
    }
    const held = heldOwner(value, scopeFacts);
    const isClass = CLASS_NODE_TYPES.has(held.owner?.type);
    if (!isClass && held.owner?.type !== 'ObjectExpression') return finish(null);
    const chain = [[owner.name, binding], ...held.links];
    // ... a literal's method is opened by any read or write of a binding on the way to it, a class's static by a
    // write alone: a read hands the statics on, which the caller census answers (`classStaticsHandedOut`)
    const opened = isClass ? scopeFacts.openedByWrite : scopeFacts.openedBinding;
    if (chain.some(([name, link]) => opened(name, link))
      || !isClass && scopeFacts.chainedLiteralOpened?.(held.owner, 'both', chain)) return finish(null);
    const slot = ownerCallSlot(held.owner, cur, scopeFacts, chain);
    if (!slot) return finish(null);
    if (isClass) classChains.push(...chain);
    const member = cur;
    [cur] = memberSlotValues(slot);
    seen.set(member, cur);
  }
  // a `new C(...)` runs the class's CONSTRUCTOR, so that is the body its result comes from
  return finish(FUNCTION_LIKE_NODE_TYPES.has(cur?.type) ? cur
    : CLASS_NODE_TYPES.has(cur?.type) ? classConstructorFunction(cur) : null);
}

// every [destructure pattern, default value] pair a pattern spells, at any depth: its
// own default, and one on a slot of the pattern below it. a pair whose left is not a pattern binds
// one name and is the alias recorder's other arm, which the pairing loop already reaches - and with
// `names` it is listed too, for the container census, whose alias values a binding's default joins
function * patternDefaultPairs(node, names = false, depth = 0) {
  if (!node || depth > PATTERN_DEFAULT_DEPTH) return;
  if (node.type === 'AssignmentPattern') {
    if (isDestructurePattern(node.left) || names && node.left?.type === 'Identifier') yield { left: node.left, right: node.right };
    yield * patternDefaultPairs(node.left, names, depth + 1);
    return;
  }
  if (node.type === 'ArrayPattern') {
    const { elements } = node;
    if (elements) for (const element of elements) yield * patternDefaultPairs(element, names, depth + 1);
  } else if (node.type === 'ObjectPattern') {
    const { properties } = node;
    if (properties) for (const prop of properties) yield * patternDefaultPairs(prop.value ?? prop.argument, names, depth + 1);
  }
}

// Closed callers contribute their own per-key claims, independently of the parameter default.
// Open callees can only discharge an argument through an exact default claim. A closed object-rest
// copy of a known constructor reads none of its non-enumerable standard statics. Other rest sources,
// bare captures and arguments-object reads keep the family. Pure may still retain the receiver.
function parameterStaticsCoverArgument(callee, index, argument, scopeFacts) {
  const parameter = dropLeadingThisParam(callee.params)[index];
  const pattern = patternSlotTarget(parameter);
  const closed = scopeFacts.closedParameterHosts.has(callee);
  const defaultSource = parameter.type === 'AssignmentPattern' ? parameter.right : null;
  const defaultPairs = closed ? [] : [...patternDefaultPairs(parameter)];
  const pairingOptions = { includeDefaults: false, followIifeReturns: true };
  const argumentsValues = aliasedValues(scopeFacts.aliases, argument, new Set());
  // The receiver may be spelled directly, through a local alias, or off a proxy global.
  // The node-only proxy canon names the latter; census scopes prove that its root is unshadowed.
  function staticClaim(value, rest = false) {
    const member = unwrapRuntimeExpr(value);
    if (!rest && !isMemberAccessNode(member)) return null;
    const key = rest ? null : staticMemberKeyName(member);
    const source = peelIifeReturnTarget(installedWriteValue(rest ? member : member.object));
    const receivers = aliasedValues(scopeFacts.aliases, source, new Set());
    const receiver = receivers.length === 1 ? receivers[0] : null;
    const root = peelIifeReturnTarget(runtimeChainRoot(receiver));
    if (root?.type !== 'Identifier'
      || scopeFacts.declarations.declares(root.name, scopeFacts.referenceScopes.get(root) ?? [])) return null;
    const object = receiver.type === 'Identifier' ? receiver.name : globalProxyMemberName({ node: receiver });
    if (rest) return staticReceiverHint('static', object) === 'function' ? object : null;
    return object && key !== null && hasOwnStaticDefinition(object, key) ? `${ object }.${ key }` : null;
  }
  let covered = true;
  let seen = false;
  walkPatternIdentifiers(pattern, ({ name }) => {
    if (!covered) return;
    const restSources = [];
    const supplied = [];
    for (const value of argumentsValues) {
      const before = supplied.length + restSources.length;
      supplied.push(...patternSlotValues(pattern, value, name, {
        ...pairingOptions,
        restSources,
        pairedSources: source => pairedSources(scopeFacts.aliases, source, new Set()),
      }));
      if (supplied.length + restSources.length === before || patternSlotSpreadShifted(pattern, value, name, pairingOptions)) {
        covered = false;
        return;
      }
    }
    if (closed && restSources.length && restSources.every(value => staticClaim(value, true))) {
      seen = true;
      return;
    }
    if (!supplied.length || restSources.length) {
      covered = false;
      return;
    }
    const defaults = closed ? [] : patternSlotValues(pattern, defaultSource, name);
    for (const { left, right } of defaultPairs) defaults.push(...patternSlotValues(left, right, name));
    const owned = new Set(defaults.map(value => staticClaim(value)).filter(Boolean));
    for (const value of supplied) {
      const claim = staticClaim(value);
      if (!claim || !closed && !owned.has(claim)) {
        covered = false;
        return;
      }
    }
    seen = true;
  });
  return seen && covered;
}

// HOW the callee keeps the argument at this position with the file that spelled it, where it does.
// the two answers are not interchangeable: a value the pattern BINDS reaches only the slots the
// pattern names, and the call returns whatever the body picked out of them; a value the callee
// RETURNS is the call's own value, so the call carries the escape question the argument raised.
// the callee is the one the call stands on - spelled inline, or named among this file's functions.
// An unexpanded spread at or before the paired slot leaves its position unknown.
function argumentKeptBy({ pairing, index, scopeFacts, factCache, callee, referencesArguments }) {
  const { args } = pairing;
  if (args.some((argument, at) => at <= index && argument?.type === 'SpreadElement')) return null;
  const spelled = peelCalleeValue(pairing.callee);
  const named = spelled?.type === 'Identifier';
  let facts = factCache.get(callee);
  let disposition = 'none';
  if (callee) {
    if (!facts) factCache.set(callee, facts = { parameters: new Map(), yielded: undefined });
    const byIndex = facts.parameters;
    disposition = byIndex.get(index);
    if (disposition === undefined) {
      const referencesArgs = referencesArguments(callee);
      const collectReads = scopeFacts.closedParameterHosts.has(callee);
      const openStatic = !collectReads && scopeFacts.classStaticChains.has(callee);
      let members;
      disposition = paramReturnsTheValue(callee, index, referencesArgs) ? 'returned'
        : paramDropsTheValue(callee, index, referencesArgs) ? 'dropped'
        : (members = parameterMemberUses(callee, index, referencesArgs, collectReads || openStatic))?.writesOnly
          ? openStatic ? members : 'global-covered'
        : members?.readKeys.size ? members
        : paramSelectsTheValue(callee, index, referencesArgs) ? 'selected'
        : paramSelectsTheValue(callee, index, referencesArgs, true) ? 'branch-selected'
        : 'none';
      if (collectReads && (typeof disposition === 'object' || disposition === 'selected')) {
        const source = parameterStaticSource(scopeFacts.parameterCallSites.get(callee), index, argument => {
          return argument.type === 'Identifier' && isStaticPlacement(argument.name) && !scopeFacts.callablePropertyWrites.has(argument.name)
            && !scopeFacts.declarations.declares(argument.name, scopeFacts.referenceScopes.get(argument) ?? []) ? argument.name : null;
        });
        const keys = typeof disposition === 'object' ? [...disposition.readKeys]
          : patternSlotTarget(dropLeadingThisParam(callee.params)[index]).properties?.map(foldedPropertyKeyName);
        if (source && keys?.length && keys.every(key => hasOwnStaticDefinition(source, key))) {
          const parameter = dropLeadingThisParam(callee.params)[index];
          scopeFacts.parameterSources.set(nodePositionKey(parameter) ?? parameter, source);
          disposition = 'bound';
        } else if (typeof disposition === 'object' && keys?.length) {
          // A closed read-only parameter owes only these keys to global injection. Keep
          // pure's namespace obligation until its scoped receiver proof succeeds.
          const parameter = dropLeadingThisParam(callee.params)[index];
          const slot = nodePositionKey(parameter) ?? parameter;
          scopeFacts.parameterSources.set(slot, { ...scopeFacts.parameterSources.get(slot), keys });
          disposition = 'global-covered';
        }
      }
      byIndex.set(index, disposition);
    }
  }
  if (typeof disposition === 'object' && isMemberAccessNode(spelled)) {
    const actual = unwrapRuntimeExpr(args[index]);
    const param = dropLeadingThisParam(callee.params)[index];
    const candidates = scopeFacts.parameterSources.get(nodePositionKey(param) ?? param)?.guarded;
    if (actual?.type === 'Identifier' && candidates?.has(actual.name)
      && !scopeFacts.declarations.declares(actual.name, scopeFacts.referenceScopes.get(actual) ?? [])
      && [...disposition.readKeys].every(key => hasOwnStaticDefinition(actual.name, key))) return 'guarded';
  }
  // A bare parameter with one proven built-in source has served reads even in a
  // fixed member callee. Patterns still owe the retained native shape below.
  if (disposition === 'global-covered' || disposition === 'bound'
    && dropLeadingThisParam(callee.params)[index].type === 'Identifier') return disposition;
  if (!isMemberAccessNode(spelled) && spelled?.type !== 'Super'
    && (disposition === 'returned' || disposition === 'dropped' || disposition === 'bound')) return disposition;
  // Every supplied value of a closed synchronous callee is already paired with its bindings.
  // Body handouts, writes and returned values therefore escape at their actual consumers.
  // Keep pure's retained-value obligation; global serves named reads through census candidates.
  const closed = scopeFacts.closedParameterHosts.has(callee) && !callee.async && !callee.generator
    && dropLeadingThisParam(callee.params).every(param => patternNamesEverySlot(param));
  if (disposition === 'none' && scopeFacts.closedParameterHosts.has(callee) && !referencesArguments(callee)
    && isDestructurePattern(patternSlotTarget(dropLeadingThisParam(callee.params)[index]))
    && parameterStaticsCoverArgument(callee, index, args[index], scopeFacts)) return 'global-covered';
  if (isMemberAccessNode(spelled) || spelled?.type === 'Super') return closed ? 'global-covered' : null;
  // Global enumerates a finite computed-key selection at the inline argument. Pure retains
  // the native pattern there, so the supplied constructor must still carry its statics.
  if (disposition === 'branch-selected') {
    const argument = unwrapRuntimeExpr(args[index]);
    const pattern = patternSlotTarget(dropLeadingThisParam(callee.params)[index]);
    const covered = !named && argument?.type === 'Identifier' && pattern?.type === 'ObjectPattern'
      && !scopeFacts.declarations.declares(argument.name, scopeFacts.referenceScopes.get(argument) ?? [])
      && pattern.properties.every(prop => patternSlotTarget(prop.value)?.type === 'Identifier'
        && (prop.computed ? flattenBranchKeys(prop.key, undefined, { requireComplete: true }) : [foldedPropertyKeyName(prop)])
          ?.every(key => hasOwnStaticDefinition(argument.name, key)));
    return covered || closed ? 'global-covered' : null;
  }
  // ... and the argument a callee only puts in a CONTAINER it yields: the call's value holds it, and
  // a read through that value lands on the argument by the same recognizer on the receiver side, so
  // nothing is narrowed that cannot then be resolved - a slot no read can name hands the container
  // out whole through the opaque-read channel. spelled inline or reached by name alike: the slot is
  // filled per CALL, and this call's slot holds this call's argument
  // The body is immutable during this census. Its returned slots are one fact per
  // callee, shared by every argument and call, including a rejected container.
  if (facts && facts.yielded === undefined) facts.yielded = calleeYieldedContainer(callee, { unwrap: unwrapRuntimeExpr });
  const yielded = facts?.yielded;
  if (yielded?.confined.has(index) && yielded.slots.some(([, at]) => at === index)) return 'bound';
  // A member read without the closed-source proof above still needs the family. A yielded
  // container only discharges parameters occurring in its literal slots.
  if (disposition !== 'selected') return closed ? 'global-covered' : null;
  if (named && parameterStaticsCoverArgument(callee, index, args[index], scopeFacts)) return 'global-covered';
  // a named callee's supplied slot may be ineligible for argument synthesis. keep its independent
  // family obligation unless the static claims above already cover the global read
  return named ? closed ? 'global-covered' : 'held' : 'bound';
}

// does this pattern NAME every slot it reads? a computed key the census cannot fold reads a slot
// nothing here can name, and a REST element takes every own property in one binding - either way the
// value is read past what the pairing resolves, so the pattern stops standing for the whole of it
function patternNamesEverySlot(pattern, branchKeys = false) {
  const work = [pattern];
  while (work.length) {
    const current = work.pop();
    switch (current?.type) {
      // a REST element carries no key to fold, so the same read answers for it: it binds every own
      // property the pattern did not name, which is the whole of the value all over again
      case 'ObjectPattern':
        for (const property of current.properties) {
          if (foldedPropertyKeyName(property) === null
            && !(branchKeys && property.computed
              && flattenBranchKeys(property.key, undefined, { requireComplete: true })?.length)) return false;
          work.push(property.value);
        }
        break;
      case 'ArrayPattern':
        for (const element of current.elements) if (element) work.push(element);
        break;
      case 'AssignmentPattern': work.push(current.left); break;
      default: break;
    }
  }
  return true;
}

// A stable number per scope node within one census table, independent of source positions.
function scopeId(scopeIds, scope) {
  if (!scopeIds.has(scope)) scopeIds.set(scope, scopeIds.size);
  return scopeIds.get(scope);
}

// the record keys are DECLARATION-qualified names (`r#3`): a name spelled in a scope chain resolves
// to the innermost declaration the chain reaches, so records and containers pair by binding, never
// by spelling alone. `containers` maps each qualified container to its literals; `containerSlotIndex`
// is the reader's map from a declaring node (or a bare name, as the union of its declarations) to
// the key. Source positions preserve declaration identity through clones and rebuilt regions;
// synthesized declarations without a source span use their node identity. The index is file-local.
function buildContainerIndex(declared, containerDeclarations, unrootedKeys) {
  const scopeIds = new Map([[null, 0]]);
  // the declaration key a name resolves to in a scope chain, or null for an undeclared (global) name
  function qualify(name, scopes) {
    const scope = declared.resolve(name, scopes);
    return scope === undefined ? null : `${ name }#${ scopeId(scopeIds, scope) }`;
  }
  const containers = new Map();
  const containerSlotIndex = {
    owners: new Map(),
    byName: new Map(),
    writes: new Map(),
    aliasedWrites: new WeakSet(),
    escapes: new Map(),
    nonIterationEscapes: new Set(),
    unrootedKeys,
  };
  for (const declaration of containerDeclarations) {
    // An assignment installs its literal on the existing binding, even when the write runs in
    // another block or closure. The literal's own captures still belong to that write's scope.
    const key = declaration.node ? `${ declaration.name }#${ scopeId(scopeIds, declaration.scope) }`
      : qualify(declaration.name, declaration.scopes);
    if (!key) continue;
    let entry = containers.get(key);
    if (!entry) {
      entry = { name: declaration.name, literals: [], arrayLiteral: false, container: false };
      containers.set(key, entry);
    }
    entry.literals.push({ literal: declaration.literal, scopes: declaration.scopes });
    if (declaration.arrayLiteral) entry.arrayLiteral = true;
    else entry.container = true;
    if (declaration.node) containerSlotIndex.owners.set(nodePositionKey(declaration.node) ?? declaration.node, key);
    // ... and a CLASS a declarator binds is that container under its own node too: the class's inner
    // name enters it there
    if (declaration.literal?.type === 'ClassExpression' && declaration.literal !== declaration.node) {
      containerSlotIndex.owners.set(nodePositionKey(declaration.literal) ?? declaration.literal, key);
    }
    let keys = containerSlotIndex.byName.get(declaration.name);
    if (!keys) containerSlotIndex.byName.set(declaration.name, keys = []);
    if (!keys.includes(key)) keys.push(key);
  }
  // The type resolver can present the other parser's copy of a lexical scope.
  let sourceScopes;
  function scopedKey(name, scope) {
    let id = scopeIds.get(scope);
    if (id === undefined) {
      const position = nodePositionKey(scope);
      if (!position) return null;
      sourceScopes ??= new Map([...scopeIds].filter(([node]) => node).map(([node, number]) => [`${ node.type }:${ nodePositionKey(node) }`, number]));
      id = sourceScopes.get(`${ scope.type }:${ position }`);
    }
    return id === undefined ? null : `${ name }#${ id }`;
  }
  return { qualify, scopedKey, containers, containerSlotIndex };
}

// `qualify` resolves a name in its scope chain to its declaration key: the alias and its target
// root are both keyed that way, so an alias declared in one function never stands for a target
// declared in another under the same spelling
function publishPlainAliases(aliasValues, recordEscaped, qualify, containers) {
  const plainAliases = new Map();
  const grouped = new Map();
  for (const [name, values] of aliasValues) {
    for (const item of values) {
      const key = qualify(name, item.bindingScopes ?? item.scopes);
      if (!key) continue;
      let entries = grouped.get(key);
      if (!entries) grouped.set(key, entries = []);
      entries.push(item);
    }
  }
  for (const [key, values] of grouped) {
    // a name stands for EVERY value it took, so the alias is a LIST of roots - one entry is that list
    // at length one. a SELECTING init contributes one entry per arm, and reading the name then
    // reaches both containers instead of neither. An opaque value stays under the name itself;
    // it does not invalidate earlier sources. Actual writes still reach every known candidate.
    // Member captures beside opaque values may form expanding cycles through wrapper slots.
    // An own literal path terminates in the source tree, so retaining that capture cannot
    // introduce such a cycle. Other member paths retain the existing slot invalidation.
    const opaque = values.some(item => item.target ? !qualify(item.target.root, item.scopes)
      : !CENSUS_CONTAINER_TYPES.has(unwrapRuntimeExpr(item.rawValue)?.type));
    if (opaque && values.some(item => {
      if (!item.target?.keys.length) return false;
      const root = qualify(item.target.root, item.scopes);
      const literals = containers.get(root)?.literals;
      if (!literals?.length || grouped.get(root)?.some(value => value.target)) return true;
      return literals.some(({ literal, scopes }) => {
        if (literalIdentifierSlots(literal).some(([, name]) => qualify(name, scopes))) return true;
        let current = literal;
        for (const part of item.target.keys) {
          if (literalHasUnnameableSlot(current)) return true;
          const slots = containerSlotValues(current, part);
          current = slots.length === 1 ? unwrapRuntimeExpr(slots[0]) : null;
          if (current?.type !== 'ObjectExpression' && current?.type !== 'ArrayExpression') return true;
        }
        return false;
      });
    })) {
      for (const item of values) if (item.target) recordEscaped([item.rawValue], item.scopes);
      continue;
    }
    const targets = values.map(item => {
      const root = item.target && qualify(item.target.root, item.scopes);
      // A literal or opaque value is owned by this binding; a global names no local container.
      return root ? { root, keys: item.target.keys } : { root: key, keys: [] };
    });
    // An own value alone needs no alias entry; the path resolver already leaves its name intact.
    if (targets.some(target => target.root !== key || target.keys.length)) plainAliases.set(key, targets);
  }
  return plainAliases;
}

// what a WRAPPER literal hands out beyond the containers it holds by name: a nested literal is
// walked the same way, and any other value position escapes (a spread, a member read, a call)
function wrapperLiteralEscapes(literal, includeNames = false) {
  const escapes = [];
  const work = [literal];
  while (work.length) {
    const node = unwrapRuntimeExpr(work.pop());
    if (includeNames && literalHasUnnameableSlot(node)) return [node];
    if (node?.type === 'ArrayExpression') {
      for (const element of node.elements) {
        if (element && (includeNames || unwrapRuntimeExpr(element)?.type !== 'Identifier')) work.push(element);
      }
    } else if (node?.type === 'ObjectExpression') {
      for (const prop of node.properties) {
        const value = prop.type === 'SpreadElement' ? prop.argument : prop.value;
        if (includeNames || unwrapRuntimeExpr(value)?.type !== 'Identifier') work.push(value);
      }
    } else if (node) escapes.push(node);
  }
  return escapes;
}

// does this container spell a slot the census cannot NAME - a computed key it cannot fold, a spread
// that may redefine one, an accessor whose value is a call, or a `__proto__:` prototype whose keys it
// inherits? a pattern pairing against it folds nothing, so a read through it lands on a slot only
// the runtime knows
function literalHasUnnameableSlot(literal, slotName = foldedPropertyKeyName) {
  if (literal?.type === 'ArrayExpression') return literal.elements.some(element => element?.type === 'SpreadElement');
  if (literal?.type !== 'ObjectExpression') return false;
  return literal.properties.some(prop => prop.type === 'SpreadElement'
    || prop.kind === 'get' || prop.kind === 'set'
    || slotName(prop) === null) || !!objectLiteralPrototypeValue(literal, true);
}

// writes and escapes recorded against a WRAPPER reach the containers its slots hold - a slot its literal spells
// (`wrapperSlotTargets`: `const box = [r]; box[0].w = X` replaces `r.w`; `f(box)` hands `r` out too) or one
// a write installs (`installed`: `holder.v = r`, a pattern storing into the member alike): every record under
// a wrapper slot re-homes onto the held container's own path, to a fixpoint through nested wrappers. a record
// ON the slot itself (`box[0] = other`) replaces the wrapper's slot and touches nothing inside
function propagateWrapperWrites({ writtenContainerSlots, containers, writtenSlot, qualify, plainAliases, slotPathMemo, index, installed }) {
  // A held alias names its original container and path, in the scope its literal or write captures it in.
  const slots = [];
  function holdSlot(name, keyPath, target, scopes, privateRoot = false) {
    const held = qualify(target.root, scopes);
    const inners = held ? canonicalSlotPaths(plainAliases, held, target.keys, slotPathMemo)
      .filter(([inner]) => {
        const entry = containers.get(inner);
        return entry?.container || entry?.arrayLiteral;
      }) : [];
    if (inners.length) slots.push({ name, inners, ...wrapperSlotRecords(name, keyPath, privateRoot) });
  }
  for (const [name, { literals }] of containers) for (const { literal, scopes } of literals) {
    for (const [keyPath, target, privateRoot] of wrapperSlotTargets(literal)) holdSlot(name, keyPath, target, scopes, privateRoot);
  }
  for (const { name, keyPath, targets, scopes } of installed) for (const target of targets) holdSlot(name, keyPath, target, scopes);
  if (!slots.length) return;
  // A record starts with its lexical binding key followed by a dot. Keep each root's
  // insertion order, including records that an earlier slot added in this round.
  const byRoot = Map.groupBy(writtenContainerSlots.keys(), record => record.slice(0, record.indexOf('.')));
  for (let round = 0; round < ALIAS_CHAIN_DEPTH; round++) {
    let grew = false;
    for (const slot of slots) for (const [inner, innerKeys] of slot.inners) {
      grew = rehomeWrapperRecords({ slot, byRoot, writtenContainerSlots, writtenSlot, inner, innerKeys, index }) || grew;
    }
    if (!grew) return;
  }
  // the ceiling cut a chain of wrappers still growing: every container its records would still reach - one a slot
  // holding them holds, and every one a slot of a reached container holds in turn - is left unnamed, taking their
  // values whole under its wildcard (`writtenSlot`), which no read serves by name and usage-global unions: past
  // the ceiling a chain names nothing, as every walk of the census answers there (`withinAliasWalkBudget`)
  const values = new Set();
  const pending = [];
  for (const { name, prefix, wildcards, inners } of slots) {
    const records = byRoot.get(name);
    if (records) for (const record of records) if (record.startsWith(prefix) || wildcards.has(record)) {
      for (const value of writtenContainerSlots.get(record)) values.add(value);
      for (const [inner] of inners) pending.push(inner);
    }
  }
  const slotsByName = Map.groupBy(slots, slot => slot.name);
  const reached = new Set();
  while (pending.length) {
    const name = pending.pop();
    if (reached.has(name)) continue;
    reached.add(name);
    const namedSlots = slotsByName.get(name);
    if (namedSlots) for (const slot of namedSlots) for (const [inner] of slot.inners) pending.push(inner);
  }
  for (const name of reached) writtenSlot(`${ name }.*`).push(...values);
}

// the records standing under ONE wrapper slot: those under its path, and those on the wildcard of a level above it,
// which may be that slot
function wrapperSlotRecords(name, keyPath, privateRoot = false) {
  const wildcards = new Set(keyPath.map((key, at) => `${ containerSlotKey(name, keyPath.slice(0, at)) }.*`));
  if (privateRoot) wildcards.delete(`${ name }.*`);
  return {
    prefix: `${ containerSlotKey(name, keyPath) }.`,
    wildcards,
  };
}

// the containers a wrapper literal holds in its slots (`wrapperLiteralEntries`), each the key path to the slot
// and the alias target the slot's value spells (`aliasTargetsOf`: a name, a member path off one, either arm of
// a selection), through nested literals - and a class's own static fields (`class K { static v = box }`), a
// container of statics the census indexes like a literal. A private slot propagates writes
// through its value, but handing out the class alone cannot reach that slot.
function wrapperSlotTargets(literal, prefix = [], privateRoot = false) {
  const slots = [];
  const entries = CLASS_NODE_TYPES.has(literal?.type) ? (literal.body?.body ?? [])
    .filter(member => member.static && CLASS_DATA_FIELD_TYPES.has(member.type))
    .map(member => {
      const privateName = privateNameSpelling(member.key);
      return [privateName ?? foldedPropertyKeyName(member), member.value, privateName !== null];
    }) : wrapperLiteralEntries(literal);
  for (const [key, raw, privateKey] of entries) {
    const value = raw && unwrapRuntimeExpr(raw);
    if (key === null || !value) continue;
    const heldPrivate = privateRoot || !prefix.length && privateKey;
    if (value.type === 'ObjectExpression' || value.type === 'ArrayExpression') {
      slots.push(...wrapperSlotTargets(value, [...prefix, key], heldPrivate));
    } else for (const target of aliasTargetsOf(value)) if (target) slots.push([[...prefix, key], target, heldPrivate]);
  }
  return slots;
}

// the records under ONE wrapper slot, re-homed onto the container it holds; true when one landed
function rehomeWrapperRecords({ slot: { name, prefix, wildcards }, byRoot, writtenContainerSlots, writtenSlot, inner, innerKeys, index }) {
  const records = byRoot.get(name);
  if (!records) return false;
  let grew = false;
  // A self-wrapper can append to this list. Its new records belong to the next visit.
  const { length } = records;
  for (let at = 0; at < length; at++) {
    const record = records[at];
    const target = wildcards.has(record) || innerKeys === null && record.startsWith(prefix)
      ? containerSlotKey(inner, extendSlotPath(innerKeys ?? [], [null]))
      : record.startsWith(prefix) ? innerKeys.at(-1) === null ? containerSlotKey(inner, innerKeys)
        : `${ containerSlotKey(inner, innerKeys) }.${ record.slice(prefix.length) }` : null;
    if (!target) continue;
    const values = writtenContainerSlots.get(record);
    const existed = writtenContainerSlots.has(target);
    if (!existed) pushMultimap(byRoot, inner, target);
    const previousLoop = index.iterationSites?.get(target);
    const sink = writtenSlot(target, null, null, index.iterationSites?.get(record));
    if (previousLoop && !index.iterationSites.has(target)) grew = true;
    const added = values.filter(value => !sink.includes(value));
    if (!existed || added.length) grew = true;
    sink.push(...added);
    if (!target.endsWith('.*')) {
      const writes = index.writes.get(record);
      if (writes) for (const write of writes) {
        if (index.writes.get(target)?.includes(write)) continue;
        writtenSlot(target, write);
        index.aliasedWrites.add(write);
        grew = true;
      }
    }
  }
  return grew;
}

// a slot path with `keys` under it. one ending in the wildcard (an alias of an unknown slot) already
// stands for everything under its prefix, so the keys name no narrower slot
function extendSlotPath(path, keys) {
  return path.at(-1) === null ? path : [...path, ...keys];
}

// the container SLOT a member chain names, in the one spelling every record of this census owes:
// the root binding plus the whole KEY PATH under it, not one key - a container nested inside
// another (`const w = { a: { b: Object } }; w.a.b = Map`) has no name of its own, so a
// single-key record could neither be written for it nor asked about it. an unreadable hop ends
// the path in the wildcard - the access lands somewhere under the prefix that is readable.
// `keys` is null where no root binding names the chain, and the root rides back for the caller
// that descends it
function memberSlotPath(member) {
  return chainSlotPath(memberChainKeys(member, hop => memberKeyName(hop) ?? privateNameSpelling(hop.property)));
}
function chainSlotPath({ root, keys }) {
  return root?.type === 'Identifier' && keys.length ? { root, keys: slotPathKeys(keys) } : { root, keys: null };
}
// The nearest declaration owns the brand even when a nested class uses the same private name.
function privateSlotOwnerIndex(scopes, key) {
  return scopes.findLastIndex(scope => CLASS_NODE_TYPES.has(scope.type)
    && scope.body.body.some(member => privateNameSpelling(member.key) === key));
}

// ... the key path itself, ended in the wildcard at its first unreadable hop
function slotPathKeys(keys) {
  const unreadable = keys.indexOf(null);
  return unreadable === -1 ? keys : keys.slice(0, unreadable + 1);
}

// the aliased paths a name stands for, followed through alias-of-alias chains; a name that is no
// plain alias answers for itself. a SELECTING alias stands for every arm at once, so the walk carries
// a FRONTIER rather than one path - a single-root alias is that frontier at width one. the depth
// bound doubles as the cycle guard (`const a = b; const b = a`), and the width bound keeps a chain of
// selections from squaring. A limit leaves unresolved roots: every container reachable from them
// is invalidated whole (`null` path), since retaining only the last alias would miss a write that
// still reaches its source. This fallback visits each root once and never expands key paths.
function canonicalSlotPaths(plainAliases, name, keys, memo) {
  // The common case is a direct container binding. Without an alias there is no frontier to
  // expand or deduplicate; doing that work for every write in a large bundle dominated census
  // publication despite always returning the input unchanged.
  if (!plainAliases.has(name)) {
    return [[name, keys]];
  }
  const direct = plainAliases.get(name);
  if (direct.length === 1 && direct[0].root === name && direct[0].keys.length === 0) {
    return [[name, keys, true]];
  }
  const cached = memo.get(name);
  if (cached) return keys.length ? cached.map(([root, path, terminal]) => [
    root,
    path && extendSlotPath(path, keys),
    terminal,
  ]) : cached;
  // Alias edges only prepend their own keys. Resolve that prefix once per root name; every
  // concrete write suffix can then be appended without walking the same graph again.
  // Keep the deduplication keys between rounds: settled paths move unchanged while the other
  // branches expand. Converting to an array here made each round serialize those paths again.
  // Nonterminal entries use the same tuple from the first round, so the visited set can reuse
  // the frontier key instead of serializing each root and path a second time.
  let frontier = new Map([[JSON.stringify([name, [], false]), [name, [], false]]]);
  const expanded = new Set();
  const overflow = new Set();
  for (let depth = 0; depth < ALIAS_CHAIN_DEPTH; depth++) {
    const next = new Map();
    function append(entry, identity = JSON.stringify(entry)) {
      if (next.has(identity)) return;
      // The limit is on the resulting frontier, including terminal arms. Merely checking before
      // an alias expansion let settled arms accumulate far past the bound on linked structures.
      // An overflowed root is invalidated whole below, the conservative fallback promised here.
      if (next.size < ALIAS_FRONTIER_WIDTH) next.set(identity, entry);
      else overflow.add(entry[0]);
    }
    let followed = false;
    for (const [key, entry] of frontier) {
      const [root, path, terminal] = entry;
      const targets = plainAliases.get(root);
      if (terminal || !targets) {
        append(entry, key);
        continue;
      }
      if (expanded.has(key)) continue;
      expanded.add(key);
      followed = true;
      // a self target denotes the literal this name owns, not another alias hop. Settle that arm
      // while the other arms continue, or a literal-plus-alias binding would chase itself forever.
      for (const target of targets) append([target.root, extendSlotPath(target.keys, path), target.root === root && !target.keys.length]);
    }
    // Crossing aliases can reach the same slot by several paths. One candidate is sufficient;
    // counting it again at every round would grow a cycle into the width limit.
    frontier = next;
    if (!followed) break;
  }
  const resolved = frontier.values().toArray();
  const unresolved = new Set([
    ...overflow,
    ...resolved.filter(([root, , terminal]) => !terminal && plainAliases.has(root)).map(([root]) => root),
  ]);
  for (const root of unresolved) {
    const aliases = plainAliases.get(root);
    if (aliases) for (const target of aliases) unresolved.add(target.root);
  }
  // A whole-root fallback subsumes its concrete paths. Keeping both lets a wrapper cycle
  // prepend those redundant prefixes again on every propagation round, exhausting memory.
  const result = [...resolved.filter(([root]) => !unresolved.has(root)), ...unresolved.values().map(root => [root, null])];
  memo.set(name, result);
  return keys.length ? result.map(([root, path, terminal]) => [
    root,
    path && extendSlotPath(path, keys),
    terminal,
  ]) : result;
}

// the census of what this file WRITES and lets ESCAPE, collected in one walk: mutated statics and
// instance slots, written container slots keyed by declaration, plain aliases and wrapper literals,
// the containers a call hands out, and the ctor-escape stamps. one record per shape it collects;
// the reader-side questions (`isWrittenContainerSlot`, `writtenContainerSlotValues`) are answered
// from the published result, never from the walk in progress
// Only a scoped mutation prepass needs the optional site index; global census consumers do not.
// eslint-disable-next-line max-statements -- the census hub: one record per shape it collects
export function mutationShapesReducer(packages = null, collectMutationSites = false) {
  // the program node, for the ctor-escape stamps this reducer contributes at publish time: it is
  // the same census walk and the same stamp set, and the fact that decides them - which containers
  // this file loses track of - is computed here and nowhere else
  let programNode = null;
  // Some targets record a write on the member's own path in the scoped walk.
  let needsMemberMutationVisitor = false;
  const closureMemo = new Map();
  // the parameters a function DEFAULTS: the one value a parameter holds that its function spells.
  // what the calls pass is not followed - a patch routed through an argument (`install(Array)`) is
  // past the static spellings this census covers
  const defaultedParams = [];
  // the KEYS read off each name. against a class binding it answers the one question the base's
  // entry choice turns on: does this file read a static off the subclass NAME that the subclass
  // does not declare itself - the only reads that land on the INHERITED member
  const memberReadKeys = new Map();
  function recordMemberRead(name, key) {
    let keys = memberReadKeys.get(name);
    if (!keys) memberReadKeys.set(name, keys = new Set());
    keys.add(key);
  }

  // ... asked of the class node: an own static of that name answers the read itself, and a key
  // neither side can name is the conservative case
  function readsInheritedStaticOf(classNode, name) {
    const read = memberReadKeys.get(name);
    if (!read) return false;
    const own = new Set();
    const members = classNode.body?.body;
    if (members) for (const member of members) {
      if (!member.static) continue;
      const key = foldedPropertyKeyName(member);
      if (key === null) return true;
      own.add(key);
    }
    return [...read].some(key => key === null || !own.has(key));
  }
  // one record per mutation target: the node whose chain the naming walk reads, plus the facts
  // only the visit frame / the push site knows. `viaTopLevelThis` says a `this` root IS the
  // global object here; `mutatorCall` identifies a MUTATOR-CALL receiver, whose written keys
  // live in the call's source argument and never in the target's own chain; `bareCallee` names
  // the identifier such a call was made through, which decides whether it can be a mutator at all
  const targets = [];
  // Keep the host and its target: pattern leaves are visited separately from their assignment.
  // The index only skips classification; native traversal order and scope construction stay intact.
  const mutationCandidateNodes = collectMutationSites ? new Set() : null;
  let currentMutationSite;
  let markTopLevelThis = false;
  const scopesWithStores = new WeakMap();
  const suppliedCallees = new Set();
  function pushTarget(node, { installsUnknownKeys = false, bareCallee = null } = {}) {
    if (!node) return;
    const mutatorCall = installsUnknownKeys ? currentMutationSite : null;
    // A local function that writes or forwards its arguments can itself be the writer.
    // Stamp each enclosing scope once, including deferred nested functions.
    if (mutatorCall || node.type !== 'Identifier') {
      const writer = bareCallee ?? true;
      for (let i = currentScopes.length - 1; i >= 0; i--) {
        const scope = currentScopes[i];
        const previous = scopesWithStores.get(scope);
        if (previous === true || previous === writer) break;
        scopesWithStores.set(scope, previous === undefined ? writer : true);
        if (scope.type === 'FunctionDeclaration' && scope.id && scope.id.name !== writer) suppliedCallees.add(scope.id.name);
      }
    }
    targets.push({
      node,
      site: mutationCandidateNodes && currentMutationSite,
      scopes: currentScopes,
      viaTopLevelThis: markTopLevelThis,
      mutatorCall,
      bareCallee,
    });
  }
  // A selection can hold only ordinary functions. Keep its arms until the census knows
  // all declarations and writes. Any other source of the same name keeps the call open.
  const valueBound = new Map();
  const valueScopeIds = new Map([[null, 0]]);
  const pendingValueBounds = [];
  const pendingForOfHeads = [];
  const localArrayBindings = createDeclaredNameIndex();
  function valueBoundKey(name, owner) {
    return `${ name }\0${ scopeId(valueScopeIds, owner) }`;
  }
  function flushPendingValueBounds() {
    for (const { param, owner } of defaultedParams) {
      const roots = collectGateRoots(param.right, [], programNode);
      for (const root of roots) if (root.thisRooted) root.viaTopLevelThis = false;
      walkPatternIdentifiers(param.left, id => {
        recordScopedValueBound(id.name, owner, true);
        recordAliasSource(id.name, roots);
      });
    }
    for (const { name, scopes, value } of pendingValueBounds) {
      const owner = declared.resolve(name, scopes);
      recordScopedValueBound(name, owner === undefined ? null : owner, value);
    }
    const openIter = Boolean(nextReceivers || storeCalls.length
      || iteratorKeyWritten || rawUnrootedKeys.has('*'));
    for (const { id, right, owner, rightScopes, inline } of pendingForOfHeads) {
      if (inline ? openIter
        : right?.type === 'Identifier'
          && (localArrayBindings.resolve(right.name, rightScopes) !== undefined || valueBoundHas(right.name, rightScopes))) {
        walkPatternIdentifiers(id, bound => recordScopedValueBound(bound.name, owner, true));
      }
    }
  }
  function recordScopedValueBound(name, owner, value) {
    const key = valueBoundKey(name, owner);
    if (value === undefined) {
      if (!valueBound.has(key)) valueBound.set(key, undefined);
    } else if (value !== true && getFallbackBranchSlots(value) && valueBound.get(key) !== true) {
      pushMultimap(valueBound, key, value);
    } else valueBound.set(key, true);
  }
  function valueBoundHas(name, scopes) {
    const owner = scopes ? declared.resolve(name, scopes) : null;
    return valueBound.has(valueBoundKey(name, owner === undefined ? null : owner));
  }
  let patternCallees;
  // names this file binds to a FUNCTION literal - the only callees the scoped stage's inline-call
  // canon can follow to a return value, so the only ones a call-rooted chain may not rule out
  const functionBound = new Set();
  // every name this file IMPORTS: the one binding shape whose value the census cannot read, so a
  // mutator could hide behind any of them (`import dp from '@core-js/pure/object/define-property'`)
  const importBound = new Set();
  // name -> container nodes: the gate checks the chain's FIRST key against the container's
  // static keys, so `config.foo.bar = v` over `const config = {}` stays silent while
  // `NS.M.of = v` over `const NS = { M: Map }` fires
  const containerBound = new Map();
  // raw `[rootName, key]` of every member WRITE, filtered at publish time to roots that are actually
  // bound to a container literal. a single-hop write to a local object is no built-in mutation - the
  // namespace gate rightly drops it - but it DOES replace what that container's slot holds, and the
  // receiver walk must stop trusting the literal's initial member. collected raw because the
  // declaration may be traversed after the write
  const rawSlotWrites = [];
  const selectedWrites = new WeakSet();
  const rawUnrootedKeys = new Set();
  const fieldMemberWrites = new Map();
  let nextReceivers;
  let iteratorKeyWritten = false;
  let hasForOf = false;
  // receivers of an in-place array mutator: these REPOSITION existing indices, so the literal's
  // element list stops describing what a slot holds. `push` only appends and the `to*` / `with`
  // family returns copies, so neither disturbs an existing index
  const rawRepositioned = [];
  let foldedStores;
  let storeKeyPaths;
  // every raw record carries the SCOPE CHAIN it was spelled in (`frame.scopes`, kept current by
  // `visit`): at publish time a name resolves to the declaration its chain reaches, so two
  // functions each declaring `r` never pool their records - one test's `f(r)` does not write the
  // other's container. a name no chain declares is a global, and no container of this file
  let currentScopes = [];
  let currentThisOwner = null;
  // a slot write / escape record, stamped with the chain it was spelled in
  function recordSlotWrite(name, keys, value = null, scopes = currentScopes, write = null, escape = null, site = write) {
    rawSlotWrites.push([name, keys, value, scopes, write, escape, site]);
  }
  // a repositioning invocation's record, stamped the same way
  function recordRepositioned(name, values, scopes = currentScopes, computedKey = null) {
    rawRepositioned.push([name, values, scopes, computedKey]);
  }
  // scopes declaring each name (null for the module scope). Repeated declarations in one scope
  // have the same identity here; declarator and literal identities live in containerDeclarations.
  // Membership must not scan all same-named declarations on every lookup in a large bundle.
  const declared = createDeclaredNameIndex();
  // one declaration of `name`: in the innermost scope of the current chain unless the caller names it
  function declare(name, scope = declarationScopeIn(null, currentScopes)) {
    declared.recordName(name, scope);
  }
  const containerDeclarations = [];
  // class EXPRESSION -> the outer name a declarator binds it to (`const K5 = class K4 {}`)
  const classOuterNames = new WeakMap();
  // bindings of a NAMED call, filed once the escape census has resolved the callee: the container
  // the callee yields is the binding's, exactly as an inline call's is (`recordValueSource`)
  const pendingCallContainers = [];
  const pendingCallPatterns = [];
  // a container declaration: the literal (or class) a name is bound to, and whether it is an ARRAY
  // literal - inert as data until a mutator installs a built-in, a container otherwise
  function declareContainer(name, node, literal, { arrayLiteral = false, kind = null, scopes = currentScopes } = {}) {
    containerDeclarations.push({
      name,
      scope: declarationScopeIn(kind, scopes),
      scopes,
      node,
      literal,
      arrayLiteral,
    });
  }
  // ... and the LITERAL a name is bound to, filed by the one rule every spelling of the binding
  // shares: an array literal files the inert entry (a mutator may install a built-in into it later)
  // and is a container outright once a slot could hold a built-in; an object or class literal always
  // is one. the inline init, the literal an inline call yields and the one a named call yields file here
  function declareContainerLiteral(name, node, literal, { kind = null, scopes = currentScopes } = {}) {
    const array = literal.type === 'ArrayExpression';
    if (array) declareContainer(name, node, literal, { arrayLiteral: true, kind, scopes });
    if (!array || literal.elements.some(canHoldBuiltIn)) declareContainer(name, node, literal, { kind, scopes });
  }
  // the bindings a node DECLARES: a parameter in the scope the function opens, a catch parameter
  // in its clause's, a function / class / import name in the scope around it (a class is a
  // container of statics too)
  function declareOwnBindings(node) {
    if (FUNCTION_LIKE_NODE_TYPES.has(node.type) || node.type === 'CatchClause') {
      for (const param of node.params ?? [node.param]) walkPatternIdentifiers(param, id => {
        declare(id.name, node);
        suppliedCallees.add(id.name);
      });
    } else if (node.type === 'ImportDeclaration') {
      const { specifiers } = node;
      if (specifiers) for (const specifier of specifiers) {
        if (!specifier.local?.name) continue;
        importBound.add(specifier.local.name);
        declare(specifier.local.name);
      }
    }
    if (node.id?.type !== 'Identifier') return;
    // a class binds its name as a container of its statics
    function bindClassContainer(options) {
      let nodes = containerBound.get(node.id.name);
      if (!nodes) containerBound.set(node.id.name, nodes = []);
      nodes.push(node);
      declareContainer(node.id.name, node, node, options);
    }
    switch (node.type) {
      case 'FunctionDeclaration':
        functionBound.add(node.id.name);
        declare(node.id.name);
        break;
      case 'ClassDeclaration':
        declare(node.id.name);
        bindClassContainer();
        break;
      case 'ClassExpression': {
        // a class EXPRESSION binds its name inside itself alone: a container of statics there, and
        // the outer name's own container where a declarator binds the class (a plain alias of that name)
        const scopes = [...currentScopes, node];
        declare(node.id.name, node);
        const outer = classOuterNames.get(node);
        if (!outer) bindClassContainer({ scopes });
        else {
          let values = aliasValues.get(node.id.name);
          if (!values) aliasValues.set(node.id.name, values = []);
          values.push({ rawValue: node, target: { root: outer, keys: [] }, scopes });
        }
        break;
      }
    }
  }
  // a PLAIN ALIAS re-homes a value under a name this census can still follow: writes and escapes
  // spelled through the alias canonicalize onto the aliased path at publish time, so the alias's
  // own declaration is no escape of the slot (`const a = r.w`, and `var _r$w = r.w` - the spelling a
  // destructure lowering ahead of this plugin leaves), and the receiver walk keeps descending the
  // literal for a read through it. Every enumerable value contributes an alternative, including a
  // literal owned by the name itself; an opaque source does not discard the earlier alternatives.
  // `aliasValues` collects per name, `plainAliases` is the publish-time verdict.
  const aliasValues = new Map();
  // the values of a selection of a name and other values, each recorded whole with its arms beside it and
  // listed with its binding's name: the publish asks these alone which of them stand for their arms
  const mixedAliasValues = [];
  // ... and the patterns, each with the value it takes its bindings off: the publish asks these alone which
  // of those bindings stand for the paths they take
  const pendingPathPatterns = [];
  // every call, with the position its explicit-store writes take among the raw slot writes: which
  // builtin it invokes is known only once the escape census resolved the callees (`result`)
  const storeCalls = [];
  const wrappedMemberCalls = new WeakMap();
  // a container ESCAPES wherever this file hands its reference to a reader whose own writes never
  // spell the container's name at a member-write site. that is the RULE, and the visit arms below
  // are its enumeration, not a list of shapes met one by one: an argument of any call / new /
  // tagged template, a thrown value, a for-of iterable, a value RETURNED or yielded out of a
  // function, a module EXPORT, and every slot a re-home writes the reference into - another
  // binding, a member target, a class field. the container may sit INSIDE that value - an array /
  // object literal, a member read off one, a spread, a branch - so the walk descends value
  // positions recursively. one wildcard covers the family; publish-time filtering keeps it to
  // container bindings, and the global flavor stays untouched (the bail is method-aware at the
  // reader)
  // Iteration still invalidates container pairing, but records its own reason: a local loop head
  // does not expose every constructor member. The escape census follows the head's actual uses.
  // no step budget: every push is a strict SUB-NODE of what was popped, so the worklist drains in
  // the subtree's own size. the budget it used to carry guarded no cycle - it only dropped the
  // arguments pushed FIRST, and a dropped escape is an under-record the reader cannot see
  function recordEscapedContainers(argNodes, scopes = currentScopes, call = null, iteration = false, store = null) {
    const work = [...argNodes ?? []];
    while (work.length) {
      const node = unwrapRuntimeExpr(work.pop());
      if (!node) continue;
      switch (node.type) {
        case 'Identifier':
          recordSlotWrite(
            node.name,
            [null],
            null,
            scopes,
            null,
            call ? { call, argument: node } : iteration ? { iteration } : store ? { store } : null,
          );
          break;
        case 'SpreadElement': case 'RestElement': work.push(node.argument); break;
        case 'ArrayExpression': work.push(...node.elements); break;
        case 'ObjectExpression':
          for (const prop of node.properties) {
            work.push(prop.type === 'SpreadElement' ? prop.argument : prop.value);
          }
          break;
        case 'MemberExpression': case 'OptionalMemberExpression': {
          // a member read re-homes the SLOT's value, not its owner: `const m = NS.M` leaks what
          // slot M holds (writes through `m` are invisible under `NS.M`), while NS itself stays
          // put - and the slot is the one the read LANDS on, named by its whole key path off the
          // root binding (`f(ns.g.Map)` leaks `ns.g.Map`, not the `ns.g` it navigates through).
          // what the leak unsettles is UNDER that slot: which value the slot holds stays. a root no
          // binding names descends instead
          const { root, keys } = memberSlotPath(node);
          if (keys) recordSlotWrite(
            root.name,
            keys.at(-1) === null ? keys : [...keys, null],
            null,
            scopes,
            null,
            call ? { call, argument: node } : iteration ? { iteration } : null,
          );
          else if (root?.type === 'ThisExpression' && currentThisOwner?.static) {
            // A static private brand pins this read to its declaring class. Keep the
            // class's scope, not a same-named parameter of the method returning it.
            const slot = staticPrivateThisSlot(node, scopes);
            if (!slot) break;
            const { at, owner, name, privateName, keys: escaped } = slot;
            if (name) {
              recordSlotWrite(name, escaped.at(-1) === null ? escaped : [...escaped, null], null, scopes.slice(0, at + 1));
              break;
            }
            for (const field of owner.body.body) {
              if (field.static && privateNameSpelling(field.key) === privateName) work.push(field.value);
            }
          } else work.push(root);
          break;
        }
        case 'ConditionalExpression': work.push(node.consequent, node.alternate); break;
        case 'LogicalExpression': work.push(node.left, node.right); break;
        case 'SequenceExpression': work.push(node.expressions.at(-1)); break;
        // any other shape (a call result, a literal, a class) is not a traced container leak
      }
    }
  }

  function recordReturnedContainer(node) {
    const pending = handedOutValues(node);
    let owner;
    while (pending.length) {
      const value = installedWriteValue(pending.pop());
      if (!value) continue;
      if (value.type === 'Identifier') {
        owner ??= node.type === 'ArrowFunctionExpression' ? node
          : currentScopes.findLast(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type));
        recordSlotWrite(value.name, [null], null, currentScopes, null, { returnedBy: owner });
      } else if (getFallbackBranchSlots(value) || value.type === 'AssignmentExpression' && VALUE_FLOW_ASSIGN_OPS.has(value.operator)) {
        for (const arm of flattenBranchingValueNodes([value])) pending.push(arm);
      } else if (isMemberAccessNode(value)) {
        const { root, keys } = memberChainKeys(value);
        // A direct read from a fresh literal returns only the selected data property.
        const slot = (root.type === 'ObjectExpression' || root.type === 'ArrayExpression') && !keys.includes(null)
          && literalValueAt(root, keys, {}, true)?.node;
        if (slot) pending.push(slot);
        else recordEscapedContainers([value]);
      } else recordEscapedContainers([value]);
    }
  }

  // a PATTERN over a LITERAL init re-homes exactly the members that land on an IDENTIFIER binding
  // (`const [a] = [box]` makes `a` the container itself), so those values escape. a NESTED pattern
  // keeps unpacking - a read - so it recurses only where its value is itself a literal; a nested
  // pattern over an Identifier is the plain container read and must stay live (the flatten fixtures
  // depend on it). a rest target swallows the untraversed remainder, so that remainder escapes
  function recordPatternLiteralReHomes(patternNode, initNode) {
    if (initNode?.type !== 'ArrayExpression' && initNode?.type !== 'ObjectExpression') return;
    const pairs = [];
    if (patternNode.type === 'ArrayPattern' && initNode.type === 'ArrayExpression') {
      // the init read at its runtime positions; where a spread of a binding leaves none, every
      // element from it on may land in any later slot, so the slot escapes them all
      const prefix = [];
      const expanded = positionalElements(initNode.elements, null, prefix);
      const spreadAt = initNode.elements.findIndex(item => item?.type === 'SpreadElement');
      const shifted = spreadAt === -1 ? [] : initNode.elements.slice(spreadAt);
      patternNode.elements.forEach((target, index) => {
        if (!target) return;
        if (target.type === 'RestElement') pairs.push([target.argument, { rest: expanded ? expanded.slice(index) : initNode.elements }]);
        else if (index < prefix.length) pairs.push([target, prefix[index]]);
        else pairs.push([target, { rest: shifted }]);
      });
    } else if (patternNode.type === 'ObjectPattern' && initNode.type === 'ObjectExpression') {
      const byKey = new Map();
      for (const entry of initNode.properties) {
        if ((entry.type === 'ObjectProperty' || entry.type === 'Property') && !entry.computed) byKey.set(propertyKeyName(entry), entry);
      }
      for (const prop of patternNode.properties) {
        if (prop.type === 'RestElement') {
          pairs.push([prop.argument, { rest: initNode.properties }]);
          continue;
        }
        if (prop.type !== 'ObjectProperty' && prop.type !== 'Property') continue;
        const wanted = foldedPropertyKeyName(prop);
        // a duplicated key is LAST-wins, like the canonical pattern pairer reads it - taking the
        // first match re-homed a value the literal no longer holds
        pairs.push([prop.value, wanted === null ? { rest: initNode.properties } : byKey.get(wanted)?.value]);
      }
    } else return;
    for (const [rawTarget, value] of pairs) {
      // a slot DEFAULT is a second value the binding can hold (`var [a = registry] = []` binds
      // the registry), so it escapes like the paired one; peeling to the target dropped it
      if (rawTarget?.type === 'AssignmentPattern') recordEscapedContainers([rawTarget.right]);
      const target = patternSlotTarget(rawTarget);
      if (value && typeof value === 'object' && 'rest' in value) {
        for (const entry of value.rest) {
          recordEscapedContainers([entry?.type === 'ObjectProperty' || entry?.type === 'Property' ? entry.value : entry]);
        }
        continue;
      }
      if (!value) continue;
      if (target?.type === 'Identifier') recordEscapedContainers([value]);
      else if (isDestructurePattern(target)) {
        // the plain read of a nested pattern over a binding records its keys like the flat one does
        // (`[{ groupBy }] = [MyMap]` reads the static a subclass inherits)
        recordPatternMemberReads(target, value);
        recordPatternLiteralReHomes(target, unwrapRuntimeExpr(value));
      }
    }
  }

  // A destructured key is read off its source just as a member read reads it: the key is recorded
  // the same way (`{ from } = MyArray` reads the static a subclass inherits), and an array mutator
  // taken off the source detaches it, which marks the source repositioned. a key that cannot be
  // folded keeps the same conservative verdict on both counts
  function recordPatternMemberReads(patternNode, sourceNode) {
    const source = unwrapRuntimeExpr(sourceNode);
    if (patternNode?.type !== 'ObjectPattern' || source?.type !== 'Identifier') return;
    for (const prop of patternNode.properties) {
      if (prop.type !== 'ObjectProperty' && prop.type !== 'Property') continue;
      const key = foldedPropertyKeyName(prop);
      recordMemberRead(source.name, key);
      // an unfoldable computed key detaches an UNKNOWN member - admit the possibility, like the
      // member-read guard does; a numeric key is a plain slot read and detaches nothing
      const detaches = key !== null ? SLOT_CHANGING_METHODS.has(key)
        : prop.computed && plainSynthKeyName(prop.key) === null;
      if (detaches) recordRepositioned(source.name, []);
    }
  }

  // files under the binding `name` a pattern takes off `source` the alias values it holds: one per alias
  // target the source spells down each key path the pattern spells to it (`aliasTargetsOf`: `{ inner: v } =
  // box` makes `v` an alias of `box.inner`, and `= c ? box : other` of either arm's). `anySlot`: a rest or a
  // key no canon folds stands for some slot under the source, its wildcard, so a write through the binding
  // still lands on the container. false where no name roots the source or the pattern names no path to the
  // binding
  function recordPatternPathAlias({ pattern, name, source, scopes, bindingScopes, anySlot = false }) {
    const paths = patternRootKeyPathsFor(pattern, name) ?? (anySlot ? [[null]] : null);
    const landings = (paths ?? []).flatMap(keys => aliasTargetsOf(source, keys)).filter(Boolean);
    if (!landings.length) return false;
    let values = aliasValues.get(name);
    if (!values) aliasValues.set(name, values = []);
    for (const target of landings) values.push({ rawValue: source, target, scopes, bindingScopes });
    return true;
  }

  // files under the binding `name` the alias values of a value `held` it takes, read in `scopes`: each alias
  // target the value spells (`aliasTargetsOf`, through every level of a selection). a SELECTING value stands
  // for each of its ARMS at once - the name reaches whichever container the branch settles on - so it records
  // one alias value per arm. read as a single value the selection has no target at all, and every arm was filed as a
  // container the file had lost track of: both families then owed their whole namespace for one static
  // read through the name. one mixing a name with other values stays whole, its arms kept beside it for
  // the publish to take where the binding stores a constructor by name. a container LITERAL bound to a
  // name is a WRAPPER: a container it holds by NAME stays followable (writes through the wrapper reach it
  // at publish time), everything else inside escapes - and so does a slot read through a key no canon
  // names (`const v = box[k]`), which still lands the binding's writes under the wildcard it sits in,
  // where the direct spelling (`box[k].C = v`) files them
  function recordAliasValues(name, held, scopes = currentScopes) {
    const selecting = !!getFallbackBranchSlots(unwrapRuntimeExpr(held));
    const armValues = (selecting ? selectingValueArms(unwrapRuntimeExpr(held)) : [held]).flatMap(arm => {
      const landings = aliasTargetsOf(arm);
      return landings.length && landings.every(Boolean) ? landings.map(target => ({ rawValue: arm, target, scopes }))
        : { rawValue: arm, target: null, scopes };
    });
    const named = armValues.filter(item => item.target).length;
    const recorded = named === armValues.length ? armValues
      : [{ rawValue: held, target: null, scopes, arms: selecting && named ? armValues : null }];
    const escaping = recorded[0].target ? new Set(recorded.filter(item => item.target.keys.at(-1) === null).map(item => item.rawValue))
      : [held];
    for (const value of escaping) recordEscapedContainers(wrapperLiteralEscapes(unwrapRuntimeExpr(value)), scopes);
    let values = aliasValues.get(name);
    if (!values) aliasValues.set(name, values = []);
    values.push(...recorded);
    if (recorded[0].arms) mixedAliasValues.push({ name, item: recorded[0] });
  }
  // the alias-source roots of a value: EVERY leaf of the composite, not just the first one
  // (`var O = c ? Object : Reflect` lost `Reflect` to a `[0]` read), stamped with the frame fact
  // only the visit can see - a `this` root is the global object where IT sits, not where a later
  // write does. the roots stay raw: naming them here would read a half-built alias map, so the
  // resolution is the reader's, at `result` time
  function sourceRoots(valueNode) {
    const roots = collectGateRoots(valueNode, [], programNode);
    for (const root of roots) if (root.thisRooted) root.viaTopLevelThis = markTopLevelThis;
    return roots;
  }

  // alias name -> what its source stands for: the source's own gate roots, a bare KEY name for a
  // pattern slot (`const { Object: O } = globalThis` makes O the `Object` namespace), or null
  // when the gate cannot tell and the point query must open
  const aliasSourceRoot = new Map();
  let restCopies;
  let exposedAliases;
  let methodsFromThis;

  // the map is flat and scope-blind, so one name may be recorded from several declarations and
  // several writes (`a ||= box` keeps what `a` already held). those are ALTERNATIVES, not a
  // correction - last-write-wins dropped every earlier source without opening the query.
  // Own each list: one call can supply several pattern bindings, which must not share a mutable
  // sink. Appending then costs only the new sources, not the accumulated fan of all prior calls.
  function recordAliasSource(name, sources) {
    if (sources?.some(source => source.thisRooted && source.keys.length === 1)) (methodsFromThis ??= new Set()).add(name);
    const known = aliasSourceRoot.get(name);
    if (known === null) return;
    if (!exposedAliases && sources?.some(source => source.keys?.at(-1) === 'prototype')) exposedAliases = new Set();
    if (sources === null) aliasSourceRoot.set(name, null);
    else if (known === undefined) aliasSourceRoot.set(name, [...sources]);
    else for (const source of sources) known.push(source);
  }
  // bindings that ARE the global object (a proxy-entry import / require): a chain off one names the
  // namespace in its FIRST key exactly as `globalThis.Object` does
  const proxyGlobalBound = new Set();
  // the module source a `require('<entry>')` / `<interop>(require('<entry>'))` init names, or null.
  // the require shape itself comes from the shared canon (it also knows the optional-call, sequence
  // -callee and TS-wrapper spellings); this adds only the single interop-wrapper layer, matched by
  // SHAPE rather than by helper name so every bundler's spelling is covered
  function requiredSourceOfInit(value) {
    const node = unwrapRuntimeExpr(value);
    const direct = requireCallSource(node);
    if (direct) return direct;
    const inner = node?.type === 'CallExpression' && node.arguments?.length === 1 ? node.arguments[0] : null;
    return inner ? requireCallSource(inner) : null;
  }

  // the value a binding takes - a declarator's init, an assignment's right side, a for-of head's
  // sole element - classified once: alias, container, function, proxy-global; a pattern id re-homes
  // the literal's slots instead
  function recordValueSource(id, rawValue, declaratorNode = null, kind = null) {
    // a declarator without an init stores nothing yet: it is neither an alias nor a container, and
    // counting it as a value would make the for-of head's element a SECOND value of its binding
    if (!rawValue) return;
    // a value RE-HOMED under another name escapes like a call argument does: an alias
    // (`const a = box`) takes writes the container's own name never sees, and a wrapper literal
    // (`const w = { ref: box }`) hands the same reference out through its member chain. the walk
    // is the shared escape collector, so the two families cannot drift. a PATTERN id is a READ
    // (`const { k } = box` unpacks, it re-homes nothing) - escaping it would bail every clean
    // destructure in the file. an identity self-assign (`box = box`) re-homes nothing either -
    // the value stays under the ONE name the census already tracks
    // the value the binding HOLDS is the write-value canon's answer: an effect prefix ran at the
    // declaration and a chain assignment installed its tail (`const a = (se(), r.w)`) - the reader
    // walk follows the same value, so the two agree on what is an alias
    const held = installedWriteValue(rawValue);
    const identitySelfAssign = id?.type === 'Identifier' && held?.type === 'Identifier' && held.name === id.name;
    if (id?.type === 'Identifier' && !identitySelfAssign) recordAliasValues(id.name, held);
    else if (isDestructurePattern(id)) {
      recordPatternLiteralReHomes(id, unwrapRuntimeExpr(held));
      // ... a pattern over a NAMED invocation re-homes the yielded literal's slots the same way, once
      // the callee is known
      const invocation = invocationNode(unwrapRuntimeExpr(held));
      if (invocation) pendingCallPatterns.push({ pattern: id, call: invocation, scopes: currentScopes });
      // ... and one over any other value is kept for the publish, which aliases its bindings to the paths
      // they take where a write lands through them
      else pendingPathPatterns.push({ pattern: id, source: held, scopes: currentScopes });
      recordBindingDefaults(id);
    }
    // classification reads the VALUE, not its wrapper: a TS cast / paren around a container init
    // (`const w = { k: Object } as T`) otherwise lands on the alias path and the binding never
    // registers as a container - the slot-write filter then drops its writes at publish time
    const value = unwrapRuntimeExpr(held);
    if (id?.type === 'Identifier' && value?.type === 'ClassExpression') {
      classOuterNames.set(value, id.name);
    }
    if (id?.type === 'Identifier'
      && (value?.type === 'FunctionExpression' || value?.type === 'ArrowFunctionExpression')) {
      functionBound.add(id.name);
    }
    if (id?.type === 'Identifier') {
      // module lowering turns a proxy-entry import into a require (bare, or behind an interop
      // wrapper whose `.default` is the global) - the gate must name those bindings too
      const required = requiredSourceOfInit(value);
      if (required && globalProxyNameFromImportSource(required, packages) && !userRequireAt(value, programNode)) {
        proxyGlobalBound.add(id.name);
      }
      // an array literal is inert as DATA, but a container when a slot could hold a built-in: its
      // slots are index-keyed members the receiver walk descends, so a patch THROUGH one
      // (`box[0].from = shim`) has to reach the gate or the polyfill overrides the replacement.
      // a data-only array stays inert - marking every `[1, 2, 3]` deopts namespaces wholesale,
      // since a chain whose first key cannot be read keeps every bound container in play
      // the container the binding HOLDS: the init's own literal, or the one a nav rooted at a
      // literal names - the reader walk folds such a nav into its descent, so the write side has to
      // index the binding through the same literal. classification runs on that, escapes and the
      // alias family below still on the init the source spells
      // ... or the container an INLINE invocation yields - a slot the body fills from a parameter holds
      // the argument there, which is the literal's own initial value to every reader (they pair it
      // through the call canon) and never a WRITE of the slot
      const yielded = inlineCallYieldedContainer(value, unwrapExpressionChain);
      // ... an invocation of a NAMED callee is filed the same way at publish time, when the escape
      // census has resolved which function it invokes; until then the binding stays the alias it
      // spells, which no invocation spelling leaves inert (`new f()` yields what `f` returns)
      const invocation = !yielded && invocationNode(value);
      if (invocation) pendingCallContainers.push({ name: id.name, node: declaratorNode, call: invocation, scopes: currentScopes, kind });
      const container = yielded?.literal ?? literalRootedContainer(value) ?? value;
      // ... or each arm of a SELECTION of container literals (`c ? { C: Map } : { C: Object }`): the binding
      // holds whichever ran, so a write or an escape through it reaches every arm's slot
      for (const literal of yielded ? [] : containerSelectionLiterals(value)) {
        declareContainerLiteral(id.name, declaratorNode, literal, { kind });
        let nodes = containerBound.get(id.name);
        if (!nodes) containerBound.set(id.name, nodes = []);
        nodes.push(literal);
      }
      const arrayContainer = container?.type === 'ArrayExpression' && container.elements.some(canHoldBuiltIn);
      // every array-literal binding, the inert ones included: a mutator invocation may INSTALL a
      // built-in into one later (`const b = []; b.push(Map)`), which promotes it at publish time
      const containerLiteral = arrayContainer || container?.type === 'ObjectExpression' || container?.type === 'ClassExpression';
      if (container?.type === 'ArrayExpression' && declaratorNode) {
        localArrayBindings.recordName(id.name, declarationScopeIn(kind, currentScopes));
      }
      if (containerLiteral || container?.type === 'ArrayExpression') declareContainerLiteral(id.name, declaratorNode, container, { kind });
      if (!arrayContainer && !invocation && (!value || INERT_VALUE_TYPES.has(value.type))) return;
      if (containerLiteral) {
        let nodes = containerBound.get(id.name);
        if (!nodes) containerBound.set(id.name, nodes = []);
        nodes.push(container);
      } else {
        if (declaratorNode) recordScopedValueBound(id.name, declarationScopeIn(kind, currentScopes), value);
        else pendingValueBounds.push({ name: id.name, scopes: currentScopes, value });
        // an alias stands for whatever its source value names (`const O = Object`, `const R =
        // globalThis.Reflect`); a source the naming rule cannot follow answers for itself, so
        // there is no shape to pre-filter here
        recordAliasSource(id.name, sourceRoots(value));
      }
    } else if (isDestructurePattern(id)) {
      // pattern slots pair positionally / by key downstream - flat over-approximation here
      recordPatternSlots(id, null, value, declaratorNode ? declarationScopeIn(kind, currentScopes) : undefined);
    }
  }

  // an object-pattern slot extracts the property its KEY names, so that key is what the slot can
  // stand for (`const { Object: O } = globalThis` makes O the `Object` namespace). a positional or
  // computed slot names nothing the gate can follow, and keeps the point query open
  function recordPatternSlots(pattern, names, source, owner) {
    if (!pattern || typeof pattern !== 'object') return;
    switch (pattern.type) {
      case 'Identifier':
        // A destructured declaration supplies only its own binding. An assignment
        // can write an outer binding, so keep it open until scoped resolution.
        if (owner === undefined) pendingValueBounds.push({ name: pattern.name, scopes: currentScopes, value: true });
        else {
          (patternCallees ??= createDeclaredNameIndex()).recordName(pattern.name, owner);
          recordScopedValueBound(pattern.name, owner, undefined);
        }
        recordAliasSource(pattern.name, names);
        return;
      case 'ObjectPattern': {
        const { properties } = pattern;
        if (properties) for (const prop of properties) {
          // The copy is fresh, but a write through one of its members can reach the original value.
          if (prop.type === 'RestElement') {
            recordPatternSlots(prop, null, null, owner);
            continue;
          }
          const key = prop.computed ? null : propertyKeyName(prop);
          recordPatternSlots(prop.value, key === null ? null : [key], null, owner);
        }
        return;
      }
      case 'ArrayPattern': {
        // a positional slot takes the source's element: an array LITERAL names it exactly, and any
        // other source names whatever its own chain starts from - the resolver could only follow it
        // that far either. an unreadable source keeps those slots open
        const elements = unwrapRuntimeExpr(source)?.type === 'ArrayExpression'
          ? unwrapRuntimeExpr(source).elements : null;
        const fallback = source ? sourceRoots(source) : null;
        for (let i = 0; i < (pattern.elements?.length ?? 0); i++) {
          const slotSource = elements ? elements[i] : null;
          recordPatternSlots(pattern.elements[i], elements
            ? (slotSource ? sourceRoots(slotSource) : []) : fallback, null, owner);
        }
        return;
      }
      case 'AssignmentPattern':
        recordPatternSlots(pattern.left, names, null, owner);
        return;
      case 'RestElement':
        if (pattern.argument.type === 'Identifier') (restCopies ??= new Set()).add(pattern.argument.name);
        recordPatternSlots(pattern.argument, null, null, owner);
        return;
      default: {
        // a MEMBER target inside a pattern (`({ a: obj.Map } = src)`) binds NOTHING - it is a
        // write target, and the generic child walker handed back its property NAME as a binding
        // that does not exist, opening the point query on an invented alias
        if (pattern.type === 'MemberExpression' || pattern.type === 'OptionalMemberExpression') return;
        // a wrapper around a target keeps the binding underneath it
        const peeled = unwrapRuntimeExpr(pattern);
        if (peeled !== pattern) recordPatternSlots(peeled, names, source, owner);
      }
    }
  }
  // Only fold a constant literal here. Resolving a key from a pattern can itself need the unfinished slot index.
  function constantStoreKey(property) {
    if (property?.type !== 'Identifier') return computedKeyStaticName(property);
    const aliases = CTOR_ALIAS_INITS.get(programNode);
    const [entry, other] = aliasEntriesInScope(aliases, property.name, aliasReferenceScopes(aliases, property));
    if (!entry?.keyAlias || entry.target || other) return null;
    const key = computedKeyStaticName(entry.value);
    if (key === null) return null;
    const declaration = syntheticNodeAncestry(programNode, entry.value, storeKeyPaths ??= new Map())?.parentPath;
    return declaration?.node.init === entry.value && declaration.parentPath?.node.kind === 'const' ? key : null;
  }
  function foldedStorePath(binding, name, keys, write) {
    if (!binding || !keys.includes(null) || !isMemberAccessNode(write?.left)) return keys;
    const folded = memberChainKeys(write.left, member => memberKeyName(member) ?? privateNameSpelling(member.property)
      ?? (member.computed ? constantStoreKey(member.property) : null));
    if (folded.root?.name !== name || folded.keys.includes(null)
      || folded.keys.includes('__proto__') || folded.keys.at(-1) === 'length') return keys;
    (foldedStores ??= new Set()).add(binding);
    return folded.keys;
  }

  // the container-slot record every member WRITE owes, whatever statement hosts it: the write
  // replaces what the literal's member held, so the receiver walk must stop trusting it. `value`
  // is the installed one where a write spells it verbatim, and absent where it derives one
  // ... and a write to `length` truncates or empties the level it is read off (`w.length = 0`
  // drops every element), so it is the wildcard under that level rather than a slot of its own
  function recordMemberSlotWrite(member, value = null, write = null) {
    const chains = writeTargetChains(member);
    // ... and a target that SELECTS (`(c ? a : b).k = v`) lands on one of its arms, never on each:
    // the write replaces no arm's slot for certain, so it proves no initial value dead
    if (write && chains.length > 1) selectedWrites.add(write);
    for (const chain of chains) {
      if (chain.keys.at(-1) === 'next') (nextReceivers ??= new Set()).add(member.object);
      const { root, keys } = chainSlotPath(chain);
      if (!keys) {
        const slot = root?.type === 'ThisExpression' && currentThisOwner?.static && staticPrivateThisSlot(member, currentScopes);
        if (slot?.name) recordSlotWrite(slot.name, slot.keys, value, currentScopes.slice(0, slot.at + 1), write, null, currentMutationSite);
        else recordUnrootedWrite(chain);
      } else {
        const last = keys.length - 1;
        if (keys[last] === 'length') keys[last] = null;
        else if (keys[last] === null && keys.length === chain.keys.length && member.computed) {
          const protocol = wksComputedKeyName(member.property);
          if (protocol === 'iterator' || protocol === 'asyncIterator') {
            keys[last] = Symbol[protocol];
            if (protocol === 'iterator') iteratorKeyWritten = true;
          } else if (root.name === 'Array' && keys[0] === 'prototype') iteratorKeyWritten = true;
        }
        recordSlotWrite(root.name, keys, value, currentScopes, write, null, currentMutationSite);
      }
    }
  }

  function staticPrivateThisSlot(node, scopes) {
    let privateName;
    const chain = memberChainKeys(node, member => {
      privateName = privateNameSpelling(member.property);
      return memberKeyName(member) ?? privateName;
    });
    if (!privateName || chain.root?.type !== 'ThisExpression') return null;
    const at = privateSlotOwnerIndex(scopes, privateName);
    if (at < 0) return null;
    const owner = scopes[at];
    if (!privateStaticSlotMember(owner, privateName)) return null;
    return { at, owner, name: owner.id?.name ?? classOuterNames.get(owner), privateName, keys: slotPathKeys(chain.keys) };
  }

  // ... and a write through a receiver no name spells (`UNROOTED_WRITE_KEYS`)
  function recordUnrootedWrite(chain, owner = currentThisOwner, scopes = currentScopes) {
    const key = unrootedWriteKey(chain, owner);
    if (key !== null) rawUnrootedKeys.add(key);
    else if (chain.root?.type === 'ThisExpression' && chain.keys.length > 1) {
      // An instance write leaves class statics alone, but a method on the value
      // of an instance field can now return a different type.
      const home = scopes.findLast(scope => CLASS_NODE_TYPES.has(scope.type));
      if (!home) return;
      const method = chain.keys.at(-1);
      let fields = fieldMemberWrites.get(method);
      if (!fields) fieldMemberWrites.set(method, fields = new Map());
      const field = chain.keys.at(-2);
      let homes = fields.get(field);
      if (!homes) fields.set(field, homes = new Set());
      homes.add(nodePositionKey(home) ?? home);
    }
  }

  // the receiver of an in-place array mutator: a bare name repositions its own container; a MEMBER
  // chain repositions the slot it names - the wildcard under its path, the record a member write
  // owes (`w.k.unshift(v)` unsettles `w.k.*`), with the values the invocation installs beside it
  function recordMutatorReceiver(owner, values, scopes = currentScopes, thisOwner = currentThisOwner, computedKey = null) {
    if (owner?.type === 'Identifier') return recordRepositioned(owner.name, values, scopes, computedKey);
    if (owner?.type !== 'MemberExpression' && owner?.type !== 'OptionalMemberExpression') return;
    for (const chain of writeTargetChains(owner)) {
      const { root, keys } = chainSlotPath(chain);
      if (!keys) {
        recordUnrootedWrite(chain, thisOwner, scopes);
        continue;
      }
      const slot = keys.at(-1) === null ? keys : [...keys, null];
      recordSlotWrite(root.name, slot, null, scopes);
      for (const value of values) if (value) recordSlotWrite(root.name, slot, value, scopes);
    }
  }

  // the parameters a function literal defaults (`defaultedParams`), paired by the gate once the walk is
  // over; a pattern defaulted to a binding reads its keys off it whenever a call omits the argument, and
  // takes its bindings off it then as a declarator's pattern does off its init. every default a parameter -
  // or a catch clause's - spells for one of its names, its own included, is a value that name holds
  // (`recordBindingDefaults`), what a call passes being what the census does not follow
  function recordDefaultedParams(node) {
    const catchParam = node.type === 'CatchClause' ? node.param : null;
    if (!FUNCTION_LIKE_NODE_TYPES.has(node.type) && !catchParam) return;
    const scopes = [...currentScopes, node];
    for (const param of catchParam ? [catchParam] : dropLeadingThisParam(node.params ?? [])) {
      recordBindingDefaults(param, scopes);
      if (param.type !== 'AssignmentPattern') continue;
      defaultedParams.push({ param, owner: node });
      recordPatternMemberReads(param.left, param.right);
      if (isDestructurePattern(param.left)) pendingPathPatterns.push({ pattern: param.left, source: param.right, scopes });
    }
  }

  // ... and the defaults any binding pattern spells for its names, at any depth: each one a value the
  // name holds where its slot comes up undefined, recorded as the alias values a declarator's init is
  function recordBindingDefaults(pattern, scopes = currentScopes) {
    for (const { left, right } of patternDefaultPairs(pattern, true)) {
      if (left.type === 'Identifier') recordAliasValues(left.name, installedWriteValue(right), scopes);
    }
  }

  // the write-TARGET ladder, one for every host that has one: a member, a destructure pattern or
  // a bare name are the three shapes a target takes, and the hosts differ only in what the RIGHT
  // side IS - an assignment stores it in the target, a for-x head ITERATES it and stores its
  // elements, which is why the value-source half is the caller's answer and not the shape's.
  // `installed` is the value the write spells verbatim, absent where it derives or iterates one
  function recordWriteTarget(left, right, { rightIsTheValue, installed = null, write = null }) {
    if (left?.type === 'MemberExpression' || left?.type === 'OptionalMemberExpression') {
      // an unreadable write key writes an UNKNOWN slot - the wildcard admits the possibility,
      // mirroring the read guard's rule for an unreadable member key
      recordMemberSlotWrite(left, installed, write);
      // ... and the value the write STORES is re-homed onto a member (`registry.ref = box`,
      // `exports.cache = box`, `this.store = box`), where a later write through the new path
      // spells nothing this census can see
      if (installed) recordEscapedContainers([installed], currentScopes, null, false, write);
      pushTarget(left);
      return;
    }
    if (isDestructurePattern(left)) {
      // an assignment pattern reads its keys exactly like its declaration twin - `({ reverse } =
      // box)` and `var { reverse } = box` take the same member off the same source, so both arms
      // owe the same record
      recordPatternMemberReads(left, right);
      const paired = rightIsTheValue ? patternMemberTargetPairs(left, unwrapRuntimeExpr(right)) : [];
      const members = [];
      collectForXWriteMembers(left, members);
      for (const member of members) {
        needsMemberMutationVisitor = true;
        const stored = paired.filter(([target]) => target === member);
        if (!stored.length) recordMemberSlotWrite(member);
        for (const [, value] of stored) recordMemberSlotWrite(member, value);
        // ... re-homing what it stores onto the member exactly as the flat `=` does above
        recordEscapedContainers(stored.map(([, value]) => value));
        pushTarget(member);
      }
      // bare identifier elements assign global slots like the flat form - gate on them too
      walkPatternIdentifiers(left, id => pushTarget(id));
      if (rightIsTheValue) recordValueSource(left, right);
      else recordPatternLiteralReHomes(left, unwrapRuntimeExpr(right));
      return;
    }
    if (rightIsTheValue) recordValueSource(left, right);
    // a bare reassignment of a global name writes the global slot - the Identifier itself gates
    // the scoped pass (bound / lowercase writes filter out there)
    if (left?.type === 'Identifier') pushTarget(left);
  }

  // Record the values a loop head receives: enumerable elements feed its declaration or
  // assignment pattern, while an unknown iterable records an iteration escape.
  // A name over several literal containers can receive each one; nonliteral alternatives escape.
  function recordForOfIterable(node) {
    const head = node.left.type === 'VariableDeclaration' && node.left.declarations.length === 1
      ? node.left.declarations[0] : null;
    const elements = forOfIterableElements(node);
    if (!head && elements && isDestructurePattern(node.left)) {
      for (const element of elements) recordWriteTarget(node.left, element, { rightIsTheValue: true, write: node });
      return;
    }
    // ... and a MEMBER head stores each element in the slot it names, a NAME head holds it (`let A;
    // for (A of list)`) - each as the flat `=` stores its value
    const target = !head && elements && unwrapRuntimeExpr(node.left);
    if (isMemberAccessNode(target) || target?.type === 'Identifier') {
      for (const element of elements) recordWriteTarget(target, element, { rightIsTheValue: true, installed: element, write: node });
      return;
    }
    // ... a name head over an iterable no literal spells holds whatever it hands out
    const binding = head?.id ?? unwrapRuntimeExpr(node.left);
    if (!elements && binding) walkPatternIdentifiers(binding, id => suppliedCallees.add(id.name));
    if (!head && binding?.type === 'Identifier') {
      pendingValueBounds.push({ name: binding.name, scopes: [...currentScopes, node], value: true });
    }
    if (head) {
      pendingForOfHeads.push({
        id: head.id,
        right: elements ? null : unwrapRuntimeExpr(node.right),
        owner: declarationScopeIn(node.left.kind, [...currentScopes, node]),
        rightScopes: currentScopes,
        inline: Boolean(elements),
      });
    }
    if (!head || !elements) {
      recordEscapedContainers([node.right], currentScopes, null, node);
      return;
    }
    // the head binds INSIDE the loop's own scope, the frame its declarator is visited in - the
    // records made here, at the loop node, have to name that chain or the alias never pairs with
    // its declaration
    const outerScopes = currentScopes;
    currentScopes = [...currentScopes, node];
    // ... and a PATTERN head UNPACKS the element it binds, which is a READ: it re-homes exactly what
    // its own leaves bind, the declarator lane's answer for the same pair. the blanket escape above
    // filed every container slot the element NAMES as WRITTEN instead, and the pure receiver walk
    // then declined the very literal `const { from } = W.w` resolves through
    if (head.id.type !== 'Identifier') {
      for (const element of elements) {
        recordPatternMemberReads(head.id, element);
        recordValueSource(head.id, element, head, node.left.kind);
      }
    } else if (elements.length === 1) recordValueSource(head.id, elements[0], head, node.left.kind);
    else {
      for (const element of elements) {
        const value = unwrapRuntimeExpr(element);
        if (value?.type === 'ObjectExpression' || value?.type === 'ArrayExpression') {
          declareContainer(head.id.name, head, value, { kind: node.left.kind });
        } else {
          recordEscapedContainers([element], currentScopes, null, node);
          // Every alternative supplies a value and its alias roots, just as a single element.
          recordScopedValueBound(head.id.name, declarationScopeIn(node.left.kind, currentScopes), true);
          recordAliasSource(head.id.name, sourceRoots(element));
        }
      }
    }
    currentScopes = outerScopes;
  }

  // a declarator binds its names in the scope its declaration's KIND lands in (the declaration is
  // the frame's parent node), and records the value it takes
  function recordDeclarator(node, frame) {
    const { kind = null } = frame?.parentNode ?? {};
    walkPatternIdentifiers(node.id, id => declare(id.name, declarationScopeIn(kind, currentScopes)));
    recordPatternMemberReads(node.id, node.init);
    recordValueSource(node.id, node.init, node, kind);
  }

  // a for-x head assigns its target once per iteration - the same write shapes the flat `=` form
  // has, so it is classified through the same peel (`(NS.M) of xs`, `(NS.M as any) of xs`) rather
  // than off the raw node type, which answered differently on the two parsers. what it iterates is
  // never the target's own value: the loop binds the ELEMENTS
  function recordForXHead(node) {
    const left = unwrapRuntimeExpr(node.left);
    if (isMemberAccessNode(left)) needsMemberMutationVisitor = true;
    recordWriteTarget(left, node.right, { rightIsTheValue: false });
  }

  function recordAssignment(node) {
    // plain and logical assigns install the right operand verbatim, while an arithmetic compound
    // DERIVES its value, so no candidate is known for it
    const left = unwrapRuntimeExpr(node.left);
    if (left !== node.left && isMemberAccessNode(left)) needsMemberMutationVisitor = true;
    recordWriteTarget(left, node.right, {
      rightIsTheValue: true,
      installed: VALUE_FLOW_ASSIGN_OPS.has(node.operator) ? node.right : null,
      write: node.operator === '=' ? node : null,
    });
  }

  function recordMemberInvocation(node, frame) {
    if (isCallShape(node) || node.type === 'TaggedTemplateExpression') {
      const member = unwrapRuntimeExpr(node.callee ?? node.tag);
      if (member !== node.callee && isMemberAccessNode(member)) wrappedMemberCalls.set(member, node);
    }
    if (isMemberAccessNode(node) && !frame?.underTypeAnnotation) {
      const owner = unwrapRuntimeExpr(node.object);
      const parent = frame?.parentNode;
      if (owner?.type === 'Identifier' && !isMemberWriteOnlyContext(node, parent)) {
        recordMemberRead(owner.name, memberKeyName(node));
      }
      // Reading a mutator may detach it. A direct invocation also installs its arguments
      // in wildcard slots. A borrowed call records its actual receiver at the invocation.
      const invocation = isCallShape(parent) && parent.callee === node ? parent : wrappedMemberCalls.get(node);
      // Installing an async iterator does not change the positions consumed by a sync pattern.
      if (!(node.computed && wksComputedKeyName(node.property) === 'asyncIterator' && isMemberWriteOnlyContext(node, parent))
        && memberReadMayChangeSlots(node, invocation)) {
        recordMutatorReceiver(
          owner,
          invocation ? spreadInstallValues(invocation.arguments ?? callPairing(invocation).args) : [],
          currentScopes,
          currentThisOwner,
          node.computed && node.property,
        );
      }
    }
  }

  function visit(node, frame) {
    if (!programNode) {
      programNode = node;
      CONTAINER_SLOT_RECORDS.set(node, fileContainerRecords);
    }
    currentMutationSite = node;
    markTopLevelThis = !!frame?.atThisTopLevel;
    currentScopes = frame?.scopes ?? [];
    currentThisOwner = frame?.thisOwner ?? null;
    // Keep the frame above current even for a leaf, but skip its empty shape analysis.
    if (node.type === 'Identifier' || node.type === 'ThisExpression' || PRIMITIVE_LITERAL_TYPES.has(node.type)) return;
    declareOwnBindings(node);
    recordMemberInvocation(node, frame);
    // The invocation identifies a borrowed method's actual receiver and the raw store order.
    if (node.type === 'CallExpression' || node.type === 'OptionalCallExpression') {
      storeCalls.push({ node, scopes: currentScopes, thisOwner: currentThisOwner, at: rawSlotWrites.length });
    }
    recordDefaultedParams(node);
    switch (node.type) {
      case 'AssignmentExpression':
        recordAssignment(node);
        break;
      case 'UpdateExpression': {
        // a read-modify-WRITE of the same slot the plain `=` form writes, in either spelling -
        // the member (`box.M++`) or the bare global name (`Promise++`). the member spelling owes
        // the slot-write record too: it replaces what the literal's member held, and the value it
        // DERIVES is no reaching candidate
        const arg = unwrapRuntimeExpr(node.argument);
        if (arg?.type === 'MemberExpression' || arg?.type === 'OptionalMemberExpression') {
          recordMemberSlotWrite(arg, null, node);
          pushTarget(arg);
        } else if (arg?.type === 'Identifier') pushTarget(arg);
        break;
      }
      // `delete container.key` empties the slot the literal spells - the read after it must not
      // resolve the literal's member (native reads undefined / throws deeper). an unreadable key
      // deletes an UNKNOWN slot - the wildcard admits the possibility
      case 'UnaryExpression':
        if (node.operator === 'delete') {
          const target = unwrapRuntimeExpr(node.argument);
          if (target?.type === 'MemberExpression' || target?.type === 'OptionalMemberExpression') {
            recordMemberSlotWrite(target, null, node);
            pushTarget(target);
          }
        }
        break;
      case 'ForOfStatement':
        hasForOf = true;
        recordForOfIterable(node);
        recordForXHead(node);
        break;
      case 'ForInStatement':
        // `for-in` yields KEYS: the loop binding holds a string, never the container, so nothing
        // escapes here - reading `for (k in NS)` as a re-home deopted the whole container
        recordForXHead(node);
        break;
      case 'VariableDeclarator':
        recordDeclarator(node, frame);
        break;
      case 'ImportDeclaration':

        // a default OR namespace binding of a pure GLOBAL-PROXY entry (`import g from
        // '.../global-this'` / `import * as g` - bundler interop hangs the global on the
        // namespace's `.default`) is a mutation-host candidate exactly like `const g =
        // globalThis` - without it the gate never fires for `g.Map = shim` and the scoped
        // canon (which resolves the binding through the same import source) never runs.
        // `require`-style aliases already fire via the VariableDeclarator branch (a call
        // init is non-inert)
        if (globalProxyNameFromImportSource(node.source?.value, packages)) {
          const { specifiers } = node;
          if (specifiers) for (const s of specifiers) {
            if ((bindsModuleDefault(s) || s.type === 'ImportNamespaceSpecifier') && s.local?.name) {
              pendingValueBounds.push({ name: s.local.name, scopes: currentScopes, value: true });
              proxyGlobalBound.add(s.local.name);
            }
          }
        }
        break;
      case 'TSImportEqualsDeclaration':
        if (node.id?.name) importBound.add(node.id.name);
        // the TS require-import twin of the case above; adapter-less reducer reads the
        // module-reference string directly
        if (tsImportEqualsProxyName(node, null, packages, programNode)) {
          pendingValueBounds.push({ name: node.id.name, scopes: currentScopes, value: true });
          proxyGlobalBound.add(node.id.name);
        }
        break;

      case 'ThrowStatement': {
        const handler = frame.throwHandler;
        if (!handler) recordEscapedContainers([node.argument]);
        else walkPatternIdentifiers(handler.param, id => {
          const aliased = recordPatternPathAlias({
            pattern: handler.param,
            name: id.name,
            source: node.argument,
            scopes: currentScopes,
            bindingScopes: [...currentScopes, handler],
          });
          if (!aliased) recordEscapedContainers([node.argument]);
        });
        break;
      }
      case 'ReturnStatement':
      case 'ArrowFunctionExpression':
        recordReturnedContainer(node);
        break;
      case 'YieldExpression':
      case 'ExportDefaultDeclaration':
      case 'ExportNamedDeclaration':
      case 'PropertyDefinition':
      case 'ClassProperty':
        recordEscapedContainers(handedOutValues(node));
        break;
      case 'TaggedTemplateExpression':
        // the tag receives every interpolated value like a call receives its arguments
        recordEscapedContainers(node.quasi?.expressions, currentScopes, node);
        break;
      case 'NewExpression':
      case 'CallExpression':
      case 'OptionalCallExpression': {
        // ... where the target of an explicit store whose keys and values are all readable drops its
        // record at publication (`ownedStoreTargets`): the keys the store writes are recorded one by
        // one, and the wildcard beside them would block every OTHER slot of that container
        recordEscapedContainers(node.arguments, currentScopes, node);
        // babel models `Object?.assign(Array, ...)` as OptionalCallExpression with an
        // OptionalMemberExpression callee; without these both an optional `Object.assign` /
        // `Reflect.defineProperty` mutation escapes the gate and usage-pure silently substitutes
        // over the user monkey-patch (oxc folds the optional into ChainExpression, so it is unaffected).
        // a wrapper-fronted (`(0, Object).assign`) or proxy-global-member / aliased (`globalThis.Reflect`,
        // `g.Reflect`) namespace fires the gate here too; the scoped stage verifies the proxy receiver
        const { callee, args } = mutationCallArguments(node);
        const isMember = callee?.type === 'MemberExpression' || callee?.type === 'OptionalMemberExpression';
        const method = isMember && !callee.computed && callee.property?.type === 'Identifier' ? callee.property.name : null;
        // SUPERSET triggers, verified by the scoped stage: any member callee that is COMPUTED
        // (`Object[m]`, `O["defineProperty"]`) or carries a mutator-shaped NAME (a direct namespace,
        // a proxy-global chain, or an ALIASED receiver `const O = Object; O.defineProperty(...)`),
        // and any BARE identifier callee (an extracted / destructured mutator `dp(...)`). the
        // capitalized-root filter on the ARGUMENT keeps the ubiquitous lowercase calls
        // (`map.set(k, v)`, `cb(data)`) silent, preserving the gate's precision
        const fires = isMember
          ? (callee.computed || OBJECT_MUTATORS.has(method) || REFLECT_MUTATORS.has(method))
          : callee?.type === 'Identifier';
        if (fires && args?.[0]) {
          const bareCallee = isMember ? null : callee.name;
          pushTarget(args[0], { installsUnknownKeys: true, bareCallee });
          // Reflect.set(target, key, value, RECEIVER): a receiver arg redirects the data-property
          // write to the receiver, making IT the mutation host - flag both candidates
          if (args[3] && (method === 'set' || method === null || callee.computed)) {
            pushTarget(args[3], { installsUnknownKeys: true, bareCallee });
          }
        }
        break;
      }
      default:
    }
  }
  // the two facts the point query publishes, spelled the way the scoped set spells its keys:
  // a namespace whose MEMBERS a write may have replaced (`Array.of = f` -> `Array`), and a KEY
  // of the global object whose whole SLOT a write may have replaced (`window.Array = f`,
  // `Promise = Bluebird` -> the `globalThis.<key>` reading). the two answer different reader
  // questions and conflating them cost a live narrow in each direction
  const rootNames = new Set();
  const globalSlots = new Set();
  let guardWrites = null;
  let prototypeWrites;
  let exposedPrototypes;

  // the value a chain reads IS the global object - not a namespace on it
  const GLOBAL_OBJECT = Symbol('global-object');

  // every name a root IDENTIFIER can stand for, itself included, following the recorded alias
  // sources through the same naming rule. scope-LESS and binding-less by construction, which is
  // what separates it from the type layer's alias closures over host bindings (`const g = globalThis; const h = g` reaches the global
  // object from `h`). the visited set is the cycle guard here - names are finite and each is expanded
  // once - and the depth a chain may reach is the alias-chain ceiling (`withinAliasWalkBudget`), whose
  // cut answers "cannot say", never "untouched"
  // memoized at the TOP of a walk only: a nested call carries the cycle state of the walk it sits
  // in, so its answer is that walk's, but a top-level one is a property of the graph - and the
  // graph is complete before the first query. without this a file whose functions share a parameter
  // name (`t`, `e`, `v` - most files) pays the whole accumulated fan once per write through it,
  // which is quadratic in a cheap pre-pass that exists not to be
  function aliasClosure(name, seen) {
    const top = seen.size === 0;
    if (top && closureMemo.has(name)) return closureMemo.get(name);
    const names = [];
    const closed = appendAliasClosure(name, seen, names) ? names : null;
    if (top) closureMemo.set(name, closed);
    return closed;
  }

  // the walk behind `aliasClosure`, appended to ONE list: null where it cannot tell, else what the
  // appended run holds (`appendNames`). a hop reads that instead of rescanning the run, and no run
  // is copied up - a closure k hops deep costs k, where a list per hop cost k^2, and a file writing
  // through every name of such a chain k^3
  function appendAliasClosure(name, seen, names) {
    if (seen.has(name)) return appendNames(names, []);
    return withinAliasWalkBudget(appendAliasSources, { name, seen, names });
  }

  function appendAliasSources({ name, seen, names }) {
    seen.add(name);
    const source = aliasSourceRoot.get(name);
    if (source === null) return null;
    const held = appendNames(names, [name]);
    if (source === undefined) return held;
    for (const entry of source) {
      const value = typeof entry === 'string' ? appendAliasClosure(entry, seen, names) : chainValueNames(entry, entry.keys, seen, names);
      if (!value) return null;
      // a source that IS the global object keeps its proxy spelling in the list, so a chain off
      // this alias reads the same answer the direct spelling does
      const added = value === GLOBAL_OBJECT ? appendNames(names, ['globalThis']) : value;
      held.global ||= added.global;
      held.container ||= added.container;
    }
    return held;
  }

  // push names onto a closure run and report what they hold, the two facts the chain rule reads
  // off a run: `global` where one is the GLOBAL OBJECT - by name, or a binding a proxy entry fills -
  // and `container` where one has a literal bound
  function appendNames(names, added) {
    const held = { global: false, container: false };
    for (const name of added) {
      names.push(name);
      held.global ||= POSSIBLE_GLOBAL_OBJECTS.has(name) || proxyGlobalBound.has(name);
      held.container ||= containerBound.has(name);
    }
    return held;
  }

  // The scoped stage names function literals and pure invokers behind imports, aliases and default interop slots.
  // The cheap pass cannot prove the latter's source, so it conservatively admits that spelling.
  function followableCallee(root, seen) {
    if (root.calleeIsFunction || root.calleeIsDefault) return true;
    if (root.calleeName === null) return false;
    if (functionBound.has(root.calleeName)) return true;
    const aliased = aliasClosure(root.calleeName, seen);
    return !aliased || aliased.some(name => functionBound.has(name) || pureImportEntryOfProgram(programNode, name, packages));
  }

  // ONE rule for what a chain's VALUE stands for, asked by both consumers - the alias SOURCE
  // ("what does this binding hold") and a write's RECEIVER ("what is this write landing on").
  // the names it stands for go onto `names` and the answer is what they hold (`appendNames`; no
  // names at all where the chain stands for nothing the scoped stage could attribute either - the
  // query may rule the file out), `GLOBAL_OBJECT` with no names added, or `null` where this walk
  // cannot tell - the one channel the gate's superset property rides on, so every exit that cannot
  // answer takes it. `keys` is the member path READ off the root, which is not always the root
  // record's own path: a write consumes its last key as the slot it lands on
  function chainValueNames(root, keys, seen, names) {
    if (root.unnameable) return null;
    // A default slot can carry a pure invoker through an alias; only the scoped pass
    // can prove its module source. Do not discard that possible value here.
    if (keys.length === 1 && keys[0] === 'default') return null;
    // whether the scoped stage can name a CALL root is decided by its callee: it inlines the
    // return through an inline function, or through a name this file binds to one - directly or
    // down the alias chain. a callee this file never binds (`require`, an import, a host global)
    // resolves to no function there either, so the query may rule it out
    if (root.callRooted) return followableCallee(root, seen) ? null : appendNames(names, []);
    // `arguments[i]` stands for the argument the enclosing function's call sites pass at `i` -
    // which only the scoped stage, standing at the write, can pair
    if (root.name === 'arguments') return null;
    // a `this` root is the global object only in a top-level `this` context; anywhere else the
    // scoped stage attributes nothing, so `const scope = this` rules out instead of opening
    if (root.thisRooted && !root.viaTopLevelThis) return appendNames(names, []);
    // a walk in progress takes the root's closure straight into its own run; a query of its own
    // starts from the memoized closure
    const start = names.length;
    let held;
    if (root.thisRooted) held = appendNames(names, ['globalThis']);
    else if (seen.size) held = appendAliasClosure(root.name, seen, names);
    else {
      const closed = aliasClosure(root.name, seen);
      held = closed && appendNames(names, closed);
    }
    if (!held) return null;
    let rest = keys;
    if (held.global) {
      // hops through the global object stay ON it (`globalThis.self.Object` reads `Object`), so
      // the namespace is the first key that is not a proxy name; all-proxy keys - or none at
      // all - leave the chain standing on the global object itself
      let index = 0;
      while (index < keys.length && POSSIBLE_GLOBAL_OBJECTS.has(keys[index])) index++;
      names.length = start;
      if (index === keys.length) return GLOBAL_OBJECT;
      // an unreadable key, or the interop `default` hop whose far side is the global again
      if (keys[index] === null || keys[index] === 'default') return null;
      held = appendNames(names, [keys[index]]);
      rest = keys.slice(index + 1);
    }
    // the chain stands on its base when it reads the base itself, or on the base's PROTOTYPE -
    // which the scoped stage keys under BOTH spellings (`Array.prototype.at = f` records
    // `Array.prototype.at` and taints `Array`), so both are published. deeper it reads a
    // container SLOT, which only a bound literal or a class static resolves, and only in the
    // scoped stage - so a base no literal is bound to keeps this answer while one that is opens
    if (!rest.length) return held;
    if (rest.length === 1 && rest[0] === 'prototype') {
      const prototypes = appendNames(names, names.slice(start).map(name => `${ name }.prototype`));
      return { global: held.global || prototypes.global, container: held.container || prototypes.container };
    }
    return held.container ? null : held;
  }

  function recordGuardSite(node) {
    if (isCallShape(node)) recordGuardWrite(null, node);
    else if (isMemberAccessNode(node)) recordGuardWrite(memberKeyName(node), node);
  }

  function recordGuardWrite(key, site) {
    if (key === '__proto__') key = null;
    if (key !== null && !STATIC_GUARD_SLOTS.has(key)) return;
    let sites = guardWrites?.get(key);
    if (!sites) (guardWrites ??= new Map()).set(key, sites = new Set());
    sites.add(site);
  }

  // record what ONE firing write target replaces; false where the walk cannot tell and the caller
  // must open the point query
  function publishWrite(root, mutatorCall, installedKey = null) {
    // a BARE target replaces the slot its own name spells, whatever that name is bound to -
    // exactly what the scoped stage records for `Promise = Bluebird` / `[Promise] = arr`
    if (!root.keys.length && !mutatorCall) {
      if (!root.name) return false;
      globalSlots.add(root.name);
      return true;
    }
    // a MUTATOR CALL's receiver is the whole chain, and the keys it writes are spelled in the
    // call's source argument; every other write consumes its last key as the slot it lands on
    const writtenKey = mutatorCall ? installedKey : root.keys.at(-1);
    const receiver = [];
    const value = chainValueNames(root, mutatorCall ? root.keys : root.keys.slice(0, -1), new Set(), receiver);
    if (!value) return false;
    // landing ON the global object, the write replaces one of its SLOTS - and a mutator call
    // names none of them here
    if (value === GLOBAL_OBJECT) {
      if (writtenKey === null) return false;
      globalSlots.add(writtenKey);
      return true;
    }
    for (const name of receiver) {
      rootNames.add(name);
      if (name.endsWith('.prototype')) {
        (prototypeWrites ??= new Set()).add(writtenKey ?? mutatorCall);
        if (writtenKey === '__proto__') (exposedPrototypes ??= new Set()).add(name);
      }
    }
    // a key the write does not name deopts its receiver's members WHOLE - a PROTOTYPE receiver's
    // included, which leaves its constructor's own slot standing (the scoped stage's rule)
    return true;
  }

  // Publish constructor obligations from the completed container index; leaf expansion stays
  // in stampEscapesFrom, shared with the ordinary escape census.
  function stampContainers(containers, writtenContainerSlots, containerSlotIndex) {
    // A changed container retains its minted constructors in pure output, so they carry their
    // statics. Global reads already union the reaching slots and inject the selected members;
    // a write or reposition alone does not hand every constructor member to an outside reader.
    // Actual escapes are stamped by the escape census, a read through an unfoldable key among them.
    // Iteration alone only invalidates the container pairing; its head's reads decide the statics.
    // A named inherited static keeps the base's pure family when its read stays native.
    // Global resolves the selected key through the captured heritage; a known key is not
    // an unnamed read. Unknown keys and actual escapes retain their separate obligations.
    const heldNames = HELD_CTOR_NAMES.get(programNode);
    const held = heldNames && { names: heldNames, state: escapeWalkStateFor(heldNames) };
    for (const [key, { name, literals, container }] of containers) {
      if (!container) continue;
      for (const { literal: node } of literals) {
        if (held && writtenContainerSlots.has(`${ key }.*`)
          && !containerSlotIndex.escapes.get(`${ key }.*`)?.every(escape => escape?.iteration)) {
          stampEscapesFrom(programNode, node, held);
        }
        if (held && CLASS_NODE_TYPES.has(node.type) && readsInheritedStaticOf(node, name)) {
          stampEscapesFrom(programNode, node.superClass, held);
        }
      }
    }
  }

  // The gate also admits a constructor installed into a slot missing from the container literal.
  let installedSlots;
  function mayHoldWrittenBuiltin(name, key) {
    if (!containerBound.has(name)) return false;
    if (!installedSlots) {
      installedSlots = new Set();
      for (const [root, keys, value] of rawSlotWrites) if (keys.length === 1 && value && !standsForNoGlobal(installedWriteValue(value))) {
        installedSlots.add(containerSlotKey(root, keys));
      }
    }
    return installedSlots.has(containerSlotKey(name, [key]));
  }

  let mutationRoots;
  let parameterStores;
  function reflectStoreKey(args) {
    const keyNode = unwrapRuntimeExpr(args[1]);
    return computedKeyStaticName(keyNode) ?? (keyNode?.type === 'Identifier' ? null : plainSynthKeyName(keyNode));
  }
  // Deletion and a set without a value have a key but no installed value.
  function possibleReflectStore({ method, args }, aliases, roots) {
    const key = reflectStoreKey(args);
    if (key !== null && !isKnownGlobalName(key) && !hasStaticDefinitionKey(key)) return false;
    const owner = possibleStoreOwner(programNode, aliases, mutatorTarget(method, args), roots);
    return key === null && owner === 'realm' ? 'dynamic' : Boolean(owner);
  }
  // A fallback or a retained namespace can still write through a parameter.
  // Read the same target as a definite call, including an explicit Reflect.set receiver.
  function possibleRealmStore(node, roots, store, pairing) {
    const aliases = CTOR_ALIAS_INITS.get(programNode);
    if (!aliases) return false;
    if (store) return possibleReflectStore(store, aliases, roots);
    if (pairing?.argsUnknown) return false;
    const args = pairing?.args ?? node.arguments;
    const callee = peelCalleeValue(pairing?.callee ?? node.callee);
    if (isMemberAccessNode(callee)) {
      const method = staticMemberKeyName(callee);
      if (!OBJECT_MUTATORS.has(method) && !REFLECT_MUTATORS.has(method)) return false;
    } else if (!forwardedValuePositions(callee) && !(callee.type === 'Identifier' && aliases.has(callee.name))) return false;
    const { pureEntryOf } = ALIAS_SCOPE_FACTS.get(aliases);
    const pairs = queryRootValues(aliases, callee, roots, 'possibleMutators', (value, found) => {
      function add(pair) {
        if (isBuiltinMutator(pair)) found.set(mutatedStaticKey(pair.namespace, pair.method), pair);
      }
      if (!isMemberAccessNode(value)) {
        add(mutatorPairFromEntry(pureEntryOf(value)));
        return;
      }
      const method = staticMemberKeyName(value);
      if (!OBJECT_MUTATORS.has(method) && !REFLECT_MUTATORS.has(method)) return;
      const names = queryRootValues(aliases, value.object, roots, 'mutatorNamespaces', (source, namespaces) => {
        const name = realmGlobalName(programNode, source, roots)
          ?? (isMemberAccessNode(source) && possibleRealmSource(programNode, source, pureEntryOf, roots)?.static
            ? staticMemberKeyName(source) : null)
          ?? entryToGlobalHint(pureEntryOf(source)?.replace(NARROW_ENTRY, ''));
        if (name === 'Object' || name === 'Reflect') namespaces.set(name, name);
      });
      if (names.has(null)) found.set(null, null);
      else for (const namespace of names.keys()) add({ namespace, method });
    });
    if (pairs.has(null)) return Boolean(possibleStoreOwner(programNode, aliases, args[0], roots)
      || args.length > 3 && possibleStoreOwner(programNode, aliases, args[3], roots));
    let matched = false;
    for (const pair of pairs.values()) {
      const entries = mutatorInstalledValues(pair.namespace, pair.method, args);
      if (!entries.length && pair.namespace === 'Reflect') {
        const possible = possibleReflectStore({ method: pair.method, args }, aliases, roots);
        if (possible === 'dynamic') return possible;
        matched ||= possible;
        continue;
      }
      if (entries.length && entries.every(({ key }) => key !== null && !isKnownGlobalName(key) && !hasStaticDefinitionKey(key))) continue;
      const owner = possibleStoreOwner(programNode, aliases, mutatorTarget(pair.method, args), roots);
      if (owner === 'realm' && dynamicStoreKeys(aliases, entries, pair.method, args, roots)) return 'dynamic';
      matched ||= Boolean(owner);
    }
    return matched;
  }
  function recordParameterStore(original, scopes, site, node, entries = null, roots = null, store = null) {
    const key = entries || store ? null : memberKeyName(node);
    const globalSlot = entries ? entries.some(entry => entry.key === null || isKnownGlobalName(entry.key))
      : key === null || isKnownGlobalName(key);
    const staticSlot = entries ? entries.some(entry => entry.key === null || hasStaticDefinitionKey(entry.key))
      : key === null || hasStaticDefinitionKey(key);
    const aliases = CTOR_ALIAS_INITS.get(programNode);
    const dynamic = entries ? dynamicStoreKeys(aliases, entries, store.method, store.args, roots) : key === null;
    // A later pass may have folded a fallback to a known mutator. Keep the
    // same protection for indirect targets without obscuring direct writes.
    if (entries && aliases && (globalSlot || staticSlot) && !mutationRoots.uncountedWrite) {
      const owner = original.type === 'Identifier' && declared.resolve(original.name, scopes);
      if (original.type !== 'Identifier' || owner && !owner.params?.some(param => patternBindsName(param, original.name))
        && !ALIAS_SCOPE_FACTS.get(aliases).pureEntryOf(original)) {
        const source = possibleStoreOwner(programNode, aliases, original, roots);
        if (source && owner) {
          const directOwners = queryRootValues(aliases, original, roots, 'directStore', (leaf, found) => {
            const name = realmGlobalName(programNode, leaf, roots)
              ?? entryToGlobalHint(ALIAS_SCOPE_FACTS.get(aliases).pureEntryOf(leaf));
            found.set(POSSIBLE_GLOBAL_OBJECTS.has(name) ? 'globalThis' : name ?? null, true);
          });
          mutationRoots.uncountedWrite = directOwners.size !== 1 || directOwners.has(null);
        } else mutationRoots.uncountedWrite = Boolean(source);
      }
    }
    for (const receiver of chainRootArms(aliases, original)) {
      const prototype = isMemberAccessNode(receiver) && memberKeyName(receiver) === 'prototype';
      const base = prototype ? unwrapRuntimeExpr(receiver.object) : receiver;
      // The choice can sit below a realm member, as in (root || {}).Object.values.
      // Only a possible global or static write matters on this path.
      const nested = isMemberAccessNode(base);
      if (nested && !globalSlot && !staticSlot) continue;
      for (const { root: target, keys } of nested ? writeTargetChains(base) : [{ root: base }]) {
        const last = keys?.pop();
        const slot = !nested || POSSIBLE_GLOBAL_OBJECTS.has(last) ? globalSlot
          : last === null ? globalSlot || staticSlot : staticSlot;
        if (nested && (!slot || last !== null && !isKnownGlobalName(last) || keys.some(hop => !POSSIBLE_GLOBAL_OBJECTS.has(hop)))) continue;
        if (target?.type !== 'Identifier' || !suppliedCallees.has(target.name)) continue;
        const owner = declared.resolve(target.name, scopes);
        if (!owner?.params?.length) continue;
        // A computed Reflect clear needs a guard for an open realm parameter.
        // It installs no value for the ordinary parameter store analysis.
        if (!entries && store) {
          const open = mutationRoots.openRealmParameters;
          if (open && !prototype && (!nested || POSSIBLE_GLOBAL_OBJECTS.has(last))
            && owner.params.some(param => open.has(param) && patternBindsName(param, target.name))) noteDynamicWriter(owner, site);
          continue;
        }
        let stores = (parameterStores ??= new Map()).get(owner);
        if (!stores) parameterStores.set(owner, stores = []);
        const branch = nested || receiver !== original;
        stores.push({
          target,
          prototype: prototype && receiver,
          site,
          node,
          branch,
          globalSlot: slot,
          staticSlot,
          dynamic: dynamic && slot && !prototype && (!nested || POSSIBLE_GLOBAL_OBJECTS.has(last)),
        });
      }
    }
  }
  let openKeys;
  let spreadReceivers;
  let hasMutationShapes = false;
  // A caller can pass the realm as a parameter. A write to g.Error can replace the
  // global slot; a write to g.Error.isError can change a member of the object there.
  function publishParameterRoot(root, firstKey, scopes, mutatorCall) {
    if (firstKey === null || !isKnownGlobalName(firstKey)
      || !declared.resolve(root.name, scopes)?.params?.some(param => patternBindsName(param, root.name))) return false;
    if (!mutatorCall && root.keys.length === 1) {
      globalSlots.add(firstKey);
      (openKeys ??= new Set()).add(firstKey);
    } else rootNames.add(root.keys[1] === 'prototype' && (mutatorCall || root.keys.length > 2) ? `${ firstKey }.prototype` : firstKey);
    return true;
  }

  // Publish coarse roots before escape classification; both reducers consume one completed walk.
  function prepare() {
    if (mutationRoots) return;
    // the point-query gate: a slot of `Ctor` can only be written through a target whose chain
    // names `Ctor`. collecting those names lets a typing question about one slot skip the scoped
    // pass entirely, instead of paying a whole-file walk for a file that never touches that
    // namespace. `open` keeps the gate a SUPERSET of what the scoped pass can attribute: a chain
    // this walk cannot name rules nothing out
    // a parameter's own DEFAULT is a value it holds whenever a call omits the argument, spelled by
    // the function itself; what the calls pass is not followed (`defaultedParams`)
    flushPendingValueBounds();
    let initialHelpers;
    let otherStores;
    // Classify a selection only when it actually occurs as a bare callee. Cache
    // the verdict after all writes, including writes to a namesake, have arrived.
    function mutatorSource(name, scopes) {
      const owner = scopes ? declared.resolve(name, scopes) : null;
      const key = valueBoundKey(name, owner === undefined ? null : owner);
      const values = valueBound.get(key);
      if (importBound.has(name) || patternCallees?.declares(name, values === undefined ? null : scopes)
        || owner?.type === 'CatchClause') return true;
      if (!Array.isArray(values)) return values;
      const aliases = aliasValues.get(name);
      if (suppliedCallees.has(name)
        || aliases?.some(({ rawValue }) => FN_NODE_TYPES.has(rawValue?.type) && scopesWithStores.has(rawValue))) {
        valueBound.set(key, true);
        return true;
      }
      let source = false;
      for (const value of values) {
        const arms = value.operator === '||' && FN_NODE_TYPES.has(unwrapRuntimeExpr(value.right)?.type)
          && (initialHelpers ??= initialModuleHelperValues(programNode, packages)).has(value) ? [unwrapRuntimeExpr(value.right)]
          : flattenBranchingValueNodes([value], { andRightOnly: true });
        if (!arms.every(arm => {
          if (FN_NODE_TYPES.has(arm.type)) return !scopesWithStores.has(arm);
          if (!isBoundStaticReader(arm, declared)) return false;
          source = 'bound';
          return true;
        })) {
          source = true;
          break;
        }
      }
      valueBound.set(key, source);
      return source;
    }
    const escapeCensus = ESCAPE_CENSUS.get(programNode);
    for (const { node, site, scopes, viaTopLevelThis, mutatorCall, bareCallee } of targets) {
      if (bareCallee !== null) {
        const source = mutatorSource(bareCallee, scopes);
        if (source === undefined || source === false && programHasModuleThis(programNode)) continue;
        // A write could replace the reader, its bind or a classic script's global binding.
        if (source !== true && !(otherStores ??= targets.some(target => {
          if (target.mutatorCall) return target.bareCallee === null || mutatorSource(target.bareCallee, target.scopes) === true;
          const key = isMemberAccessNode(target.node) ? memberKeyName(target.node) : target.node.name;
          return typeof key !== 'string' || key === 'bind' || key === 'prototype' || key === '__proto__' || isKnownGlobalName(key)
            || hasOwnStaticDefinition('Object', key) || hasOwnStaticDefinition('Reflect', key)
            || !programHasModuleThis(programNode) && isMemberAccessNode(target.node) && valueBoundHas(key, null);
        }))) continue;
      }
      // An ordinary call can pass the alias without writing it. Bound and extracted
      // mutators contribute their actual stores when the callee census finishes.
      const callee = peelToBareExpr(mutatorCall?.callee);
      const mutatorKey = callee && memberKeyName(callee);
      const writesMembers = !callee || callee.computed && mutatorKey === null
        || OBJECT_MUTATORS.has(mutatorKey) || REFLECT_MUTATORS.has(mutatorKey);
      const roots = collectGateRoots(node, [], programNode);
      // A method supplied by the receiver can write to any argument. Positions zero
      // and three already have their own records for Object and Reflect mutators.
      if (methodsFromThis?.has(bareCallee) && mutatorCall.arguments.length > 1) {
        const { args } = mutationCallArguments(mutatorCall);
        if (node === args[0]) for (let i = 1; i < args.length; i++) {
          if (i !== 3) collectGateRoots(args[i], roots, programNode);
        }
      }
      let checkedReceiver = false;
      for (const root of roots) {
        root.viaTopLevelThis = viaTopLevelThis;
        const firstKey = root.keys[0] ?? null;
        // a `this`-rooted target fires when the key nearest the root is built-in-shaped, or
        // when the target is the bare `this` itself (a mutator-call arg whose resolvable
        // literal keys can land on the global). dynamic-key members (`this[k] = v`) and
        // lowercase instance writes (`this.x = v`) stay silent - the scoped stage records
        // nothing for them (global-object carve-out / the bare-write lowercase cut), so the
        // gate stays a superset without firing on these ubiquitous shapes
        let fires;
        if (root.unnameable || root.callRooted) fires = true;
        else if (root.thisRooted) {
          fires = firstKey === null ? !root.keys.length
            : (firstKey[0] >= 'A' && firstKey[0] <= 'Z') || POSSIBLE_GLOBAL_OBJECTS.has(firstKey);
        } else if (!root.keys.length && !mutatorCall) {
          // a BARE write target replaces the SLOT its own name spells, and the scoped stage
          // records one only for a global-shaped name - an ordinary local reassignment
          // (`a = obj.k`, `[a] = arr`) is no mutation there, so it is none here either
          fires = isGlobalSlotName(root.name) || MINTED_CAPITALIZED_NAME.test(root.name);
        } else {
          // the same admission `bareGlobalSlotEntry` gives a write, so the gate cannot rule out
          // what the scoped stage records
          fires = publishParameterRoot(root, firstKey, scopes, mutatorCall)
            || isGlobalSlotName(root.name)
            // the minted ctor-import spelling (`_Map.groupBy = patched` - a second plugin pass
            // over rewritten output, or a user-held pure ctor binding): the underscore-led
            // capitalized shape is a real candidate; over-fire costs one scoped traverse
            || MINTED_CAPITALIZED_NAME.test(root.name)
            || POSSIBLE_GLOBAL_OBJECTS.has(root.name)
            || valueBoundHas(root.name, scopes)
            // `arguments[i].x = v` writes through the argument a call site passed
            || root.name === 'arguments'
            // a container fires only for a CHAIN target (`NS.M.of = 1`): the write lands past
            // the slot the literal spells, so it can reach a built-in. the slot write itself
            // (`box.Array = Fake`) replaces no namespace - it rides the written-slot channel
            || (root.keys.length > (mutatorCall ? 0 : 1) && (containerHasKey(containerBound.get(root.name), firstKey)
              || mayHoldWrittenBuiltin(root.name, firstKey)));
        }
        // The file gate names polyfillable namespaces, but an open pass also records other free
        // receivers (`document.title`, `process.exitCode`). Keep them, imports and every `this`
        // target; only a local target proven inert by the completed census can be skipped.
        if (!checkedReceiver && escapeCensus && !mutatorCall
          && (!fires || firstKey === null || firstKey === 'prototype' || firstKey === '__proto__'
            || (root.keys.length > 1 && isKnownGlobalName(firstKey))
            || hasStaticDefinitionKey(firstKey) || STATIC_VALUE_SLOTS.has(firstKey))) {
          checkedReceiver = true;
          recordParameterStore(unwrapRuntimeExpr(node.object), scopes, site, node);
        }
        let candidate = fires || root.thisRooted || importBound.has(root.name);
        if (!fires && root.name && (mutationCandidateNodes || escapeCensus)) {
          const owner = declared.resolve(root.name, scopes);
          // The raw chain includes a function while walking its keys and parameters too.
          // Its body declarations do not prove a root local there. Concise bodies stay open.
          candidate ||= owner === undefined
            || FUNCTION_LIKE_NODE_TYPES.has(owner?.type) && !scopes.includes(owner.body);
        }
        if (candidate) mutationCandidateNodes?.add(site).add(node);
        // Keep the write itself when its receiver or its installed keys need lexical resolution.
        const leaf = root.keys.length ? root.keys.at(-1) : root.name;
        const key = mutatorCall || root.unnameable || leaf === '__proto__' ? null : leaf;
        if ((writesMembers || bareCallee !== null) && (fires || key !== null && root.keys.length)
          && (key === null || STATIC_GUARD_SLOTS.has(key))) {
          const direct = key !== null && !mutatorCall && root.keys.length === 1 && isKnownGlobalName(root.name)
            && !POSSIBLE_GLOBAL_OBJECTS.has(root.name) && !declared.declares(root.name);
          recordGuardWrite(key, direct ? root.name : mutatorCall ?? node);
        }
        if (!fires) continue;
        hasMutationShapes = true;
        if (!publishWrite(root, mutatorCall)) {
          // Even an unknown receiver writes only its named property. A mutator or an
          // unreadable target leaves the written key unknown too.
          if ((REFLECT_MUTATORS.has(mutatorKey) || OBJECT_MUTATORS.has(mutatorKey))
            && node.type === 'SpreadElement' && isCallShape(mutatorCall)
            && mutatorCall.arguments.slice(0, 4).includes(node)) {
            (spreadReceivers ??= new Set()).add(mutatorCall);
          } else (openKeys ??= new Set()).add(mutatorCall ? null : root.keys.at(-1) ?? null);
        }
      }
    }
    mutationRoots = {
      names: rootNames,
      globalSlots,
      open: !!(openKeys || spreadReceivers),
      openKeys: spreadReceivers ? new Set([null]) : openKeys,
      restCopies,
      scopesWithStores,
    };
    if (spreadReceivers || hasForOf && (nextReceivers || storeCalls.length)) mutationRoots.spreadCallers = null;
    RECORDED_MUTATION_ROOTS.set(programNode, mutationRoots);
  }

  // the value a write INSTALLS (`w.k = q = Map` installs `Map` - the write-value canon), into the slot's
  // record. an unknown slot's candidates are a set: the one binding a name reaches, written there N
  // times, is one candidate for every reader of the container
  const unknownSlotCandidates = new WeakMap();
  function recordWrittenValue(values, installed, { unknownSlot, scopes, qualify }) {
    if (!unknownSlot || installed?.type !== 'Identifier') {
      values.push(installed);
      return;
    }
    const candidate = qualify(installed.name, scopes) ?? `#${ installed.name }`;
    let seen = unknownSlotCandidates.get(values);
    if (!seen) unknownSlotCandidates.set(values, seen = new Set());
    if (seen.has(candidate)) return;
    seen.add(candidate);
    values.push(installed);
  }

  // A resolved invocation supplies the effective operands, including targets bound in
  // another scope. Publish the constructors passed to its parameter for usage-global typing.
  function publishMutatorRoots(node, mutator, args) {
    hasMutationShapes = true;
    mutationCandidateNodes?.add(node);
    const entries = mutatorInstalledValues(mutator.namespace, mutator.method, args);
    const target = unwrapRuntimeExpr(entries[0]?.targetNode);
    let supplied;
    if (target?.type === 'Identifier') {
      const aliases = CTOR_ALIAS_INITS.get(programNode);
      const scopes = aliases && aliasReferenceScopes(aliases, target);
      const param = scopes && declared.resolve(target.name, scopes)?.params?.find(parameter => parameter.name === target.name);
      supplied = param && PARAMETER_STATIC_SOURCES.get(programNode)?.get(nodePositionKey(param) ?? param)?.guarded;
    }
    for (const { targetNode, key } of entries) {
      recordGuardWrite(key, node);
      if (supplied) for (const name of supplied) {
        rootNames.add(name);
        recordGuardWrite(key, name);
      }
      for (const root of collectGateRoots(targetNode, [], programNode)) {
        if (publishWrite(root, node, key)) continue;
        (openKeys ??= new Set()).add(key);
        mutationRoots.open = true;
        mutationRoots.openKeys = openKeys;
      }
    }
  }

  // an explicit store's writes, filed where the call sat through whatever spelling the escape census
  // resolved its callee from - the member, an alias, a pure import. a target the store
  // owns drops the call's generic escape; the dominance proof trusts only an `Object.assign` that
  // surely runs
  function fileExplicitStores(builtins, callees) {
    const ownedStoreTargets = new Map();
    const assignStores = new WeakMap();
    const callRoots = new Map();
    for (let index = storeCalls.length - 1; index >= 0; index--) {
      const { node, scopes, thisOwner, at } = storeCalls[index];
      recordHopInvocation(node, (receiver, values) => {
        const local = callees?.get(node);
        if (!local) recordMutatorReceiver(receiver, values, scopes, thisOwner);
        else if (!local.params.length && local.body.body?.length === 1
          && local.body.body[0].type === 'ReturnStatement' && PRIMITIVE_LITERAL_TYPES.has(local.body.body[0].argument?.type)) {
          // A local method returning a literal cannot change its receiver's slots.
          ownedStoreTargets.set(node, receiver);
        }
      }, CTOR_ALIAS_INITS.get(programNode));
      const pairing = CENSUS_PAIRINGS.get(node);
      if (pairing?.resolvedMutator) publishMutatorRoots(node, pairing.resolvedMutator, pairing.resolvedMutator.args ?? pairing.args);
      const store = builtins?.get(node);
      const clears = store?.namespace === 'Reflect' && store.args.length > 1
        && (store.method === 'deleteProperty' || store.method === 'set' && store.args.length === 2);
      if (store ? clears : (pairing?.args ?? node.arguments).length > 1) {
        const possible = possibleRealmStore(node, callRoots, store, pairing);
        mutationRoots.uncountedWrite ||= Boolean(possible);
        if (possible === 'dynamic') noteDynamicWriter(scopes.findLast(scope => FUNCTION_LIKE_NODE_TYPES.has(scope.type)), node);
      }
      // Iteration selects a receiver, but a proven Reflect.set still writes only its explicit key.
      if (spreadReceivers?.has(node)) {
        const key = store?.namespace === 'Reflect' && store.method === 'set' && unwrapRuntimeExpr(store.args[1])?.value;
        (openKeys ??= new Set()).add(typeof key === 'string' && key !== '__proto__' ? key : null);
      }
      if ((spreadReceivers || hasForOf) && store?.namespace === 'Reflect' && store.method === 'deleteProperty'
        && CENSUS_KEY_NAMES.get(programNode)?.(store.args[1])?.includes('next') !== false) (nextReceivers ??= new Set()).add(store.args[0]);
      const writes = store && explicitStoreWrites(store);
      if (writes?.entries.length || clears && reflectStoreKey(store.args) === null) recordParameterStore(
        writes?.target ?? mutatorTarget(store.method, store.args),
        scopes,
        node,
        node,
        writes?.entries.length ? writes.entries : null,
        callRoots,
        store,
      );
      if (writes) for (const { key } of writes.entries) {
        if ((spreadReceivers || hasForOf) && key === 'next') (nextReceivers ??= new Set()).add(writes.target);
        // A closed caller can pass the realm itself to a setter. The parameter's
        // property write has the same candidate and slot as its assignment spelling.
        if (writes.target.type === 'Identifier'
          && publishParameterRoot({ name: writes.target.name, keys: [key] }, key, scopes, false)) {
          hasMutationShapes = true;
          mutationCandidateNodes?.add(node);
          mutationRoots.open = true;
          mutationRoots.openKeys = openKeys;
        }
        recordGuardWrite(key, node);
      }
      // Resolve a prototype store's keys only after the census has identified the callee.
      if (prototypeWrites?.delete(node)) {
        const entries = writes?.entries.length ? writes.entries
          : store && mutatorInstalledValues(store.namespace, store.method, store.args);
        if (!entries?.length) prototypeWrites.add(null);
        else for (const { key } of entries) prototypeWrites.add(key);
        if (!writes && entries?.length) continue;
      }
      if (!writes) {
        // Calling a method on a built-in prototype or handing it to an opaque operation
        // can install an inherited getter without an explicit property definition.
        exposePrototype(node.callee?.object);
        for (const argument of node.arguments) exposePrototype(argument);
        continue;
      }
      // ... the target and the dominance proof stay a named target's, whose keys they read from the root
      const named = writes.target.type === 'Identifier';
      if (named && writes.owned) ownedStoreTargets.set(node, writes.target);
      if (named && !spineHasOptionalHop(node) && (store.namespace === 'Object' && store.method === 'assign'
        || store.namespace === 'Reflect' && store.method === 'set' && store.args.length === 3)) {
        // A definite slot has one installed value. A later unknown or duplicate key can replace it.
        const values = new Map();
        if (writes.entries.every(({ key, value }) => {
          if (key === null || !value || values.has(key)) return false;
          values.set(key, value);
          return true;
        })) assignStores.set(node, { target: writes.target, values, store });
      }
      // ... and each write files under the root of every chain the target lands on, as a member write's does
      // (`recordMemberSlotWrite`): a selecting target replaces no arm's slot for certain, and a chain no name
      // roots owes the generic key veto, even where an accessor descriptor installs no readable data value
      if (writes.chains.length > 1) selectedWrites.add(node);
      const filed = [];
      for (const { key, value } of writes.entries) for (const chain of writes.chains) {
        const { root, keys } = chainSlotPath({ root: chain.root, keys: [...chain.keys, key] });
        if (keys) filed.push([root.name, keys, value, scopes, node]);
        else {
          recordUnrootedWrite({ root: chain.root, keys: [...chain.keys, key] }, thisOwner, scopes);
        }
      }
      rawSlotWrites.splice(at, 0, ...filed);
    }
    if (spreadReceivers) mutationRoots.openKeys = openKeys;
    return { ownedStoreTargets, assignStores };
  }

  function exposePrototype(target) {
    target = unwrapRuntimeExpr(target);
    if (target?.type === 'Identifier') {
      if (!exposedAliases || !aliasSourceRoot.has(target.name) || exposedAliases.has(target.name)) return;
    } else if (!isMemberAccessNode(target) || memberKeyName(target) !== 'prototype') return;
    const names = [];
    const pending = collectGateRoots(target, [], programNode);
    while (pending.length) {
      const root = pending.pop();
      if (!root.keys.length && root.name && !root.callRooted && !root.thisRooted && exposedAliases) {
        // Every opaque consumer shares this monotone question. Visit each alias's sources once.
        if (exposedAliases.has(root.name)) continue;
        exposedAliases.add(root.name);
        const sources = aliasSourceRoot.get(root.name);
        if (sources) for (const source of sources) {
          // Object-pattern slots name their source by key; ordinary aliases already carry a root.
          pending.push(typeof source === 'string' ? { name: source, keys: [] } : source);
        }
      } else chainValueNames(root, root.keys, new Set(), names);
    }
    for (const name of names) if (name.endsWith('.prototype')) (exposedPrototypes ??= new Set()).add(name);
  }

  // the aliases a binding is published as only where the escape census sees writes through its alias class: a
  // binding a pattern takes off a plain alias target (`const { inner: v } = box`) stands for the path down to
  // it - a default keeping it, a rest or an unfoldable key any slot under the target - wherever a write lands
  // through it, whatever it stores (`v.C = userCtor` writes `box.inner.C` too), so a static read back through
  // the path is no longer the literal's. a selection of a name and other values (`flag ? listed : { C: Set }`)
  // stands for its arms only where the class stores a global owning statics - all a static read back through
  // the name owes them for, while code writes through selections everywhere - and is handed out whole
  // elsewhere (`recordAliasValues`). each value is decided by its own binding: a namesake elsewhere in the
  // file stores what it stores
  function publishWrittenAliases() {
    if (!mixedAliasValues.length && !pendingPathPatterns.length) return;
    const stored = WRITTEN_SLOT_VALUES.get(programNode);
    const storedAliases = CTOR_ALIAS_INITS.get(programNode);
    if (!stored?.size || !storedAliases) return;
    function bindingStores(name, scopes, stores) {
      return aliasWriteNames(stored, aliasBindingKey(storedAliases, name, scopes), name).some(each => stores(stored, each));
    }
    if (writtenStoresOwner(stored)) {
      const expanded = new Set();
      for (const { name, item } of mixedAliasValues) {
        if (bindingStores(name, item.scopes, writtenNameStoresOwner)) expanded.add(item);
      }
      for (const name of new Set(mixedAliasValues.filter(({ item }) => expanded.has(item)).map(entry => entry.name))) {
        aliasValues.set(name, aliasValues.get(name).flatMap(item => expanded.has(item) ? item.arms : [item]));
      }
    }
    for (const { pattern, source, scopes } of pendingPathPatterns) walkPatternIdentifiers(pattern, ({ name }) => {
      if (bindingStores(name, scopes, writtenNameStoresAny)) recordPatternPathAlias({ pattern, name, source, scopes, anySlot: true });
    });
  }

  function fileCallContainers() {
    // a binding of a NAMED invocation holds the container its callee yields, as one of an inline one
    // does: filed now that the escape census has resolved the callees, so a write through the
    // binding registers against the literal the reader walks and a pattern over the call re-homes
    // the slots its leaves take - the reader descends both through the same call canon
    CENSUS_FINALIZATION.get(programNode)?.();
    const callees = CALL_CALLEES.get(programNode);
    function calleeOf(call) {
      return callees?.get(call);
    }
    for (const { name, node, call, scopes, kind } of pendingCallContainers) {
      const yielded = resolvedCallYieldedContainer(call, calleeOf, unwrapExpressionChain);
      if (yielded) declareContainerLiteral(name, node, yielded.literal, { kind, scopes });
    }
    for (const { pattern, call, scopes } of pendingCallPatterns) {
      const yielded = resolvedCallYieldedContainer(call, calleeOf, unwrapExpressionChain);
      if (!yielded) continue;
      const restore = currentScopes;
      currentScopes = scopes;
      recordPatternLiteralReHomes(pattern, yielded.literal);
      currentScopes = restore;
    }
    return callees;
  }

  // the written-container record, filed once: the escape census asks it of a read it would take as served
  // (`CONTAINER_SLOT_RECORDS`), ahead of this reducer's own result where the reducers run in that order
  let records = null;
  function fileContainerRecords() {
    if (records) return records;
    prepare();
    const callees = fileCallContainers();
    const { ownedStoreTargets, assignStores } = fileExplicitStores(CALL_BUILTINS.get(programNode), callees);
    // only a root BOUND to a container literal matters: `config.foo = v` over a plain object is
    // ordinary code, and reporting it would deopt every namespace read in the file. ONE published
    // map serves both records: a written slot as `name.key`, a repositioned container as the
    // wildcard `name.*` - repositioning invalidates every slot, and the reader checks both
    // spellings. the key is the BINDING's own name, never canonicalized onto `globalThis`: a
    // container is a local holder, and a holder that happens to be called `window` is not the
    // realm object - writing it under the proxy spelling put it where no reader ever looks.
    // each entry's value lists the KNOWN written value nodes of that slot (empty for
    // escapes / deletes; a repositioning INVOCATION contributes its value arguments - they land
    // in slots the walk cannot address), so usage-global can union the reaching candidates
    const writtenContainerSlots = new Map();
    function writtenSlot(slotKey, write = null, escape = null, loop = escape?.iteration) {
      let values = writtenContainerSlots.get(slotKey);
      // A wrapper may expose an element only when a particular loop runs. An
      // unrelated write or a different loop drops that ordering proof.
      if (loop && !values) (containerSlotIndex.iterationSites ??= new Map()).set(slotKey, loop);
      else if (values && containerSlotIndex.iterationSites?.get(slotKey) !== loop) containerSlotIndex.iterationSites?.delete(slotKey);
      if (!values) writtenContainerSlots.set(slotKey, values = []);
      if (slotKey.endsWith('.*')) {
        let escapes = containerSlotIndex.escapes.get(slotKey);
        if (!escapes) containerSlotIndex.escapes.set(slotKey, escapes = []);
        escapes.push(escape);
        if (!escape?.iteration) containerSlotIndex.nonIterationEscapes.add(slotKey);
      }
      if (write) {
        let writes = containerSlotIndex.writes.get(slotKey);
        if (!writes) containerSlotIndex.writes.set(slotKey, writes = []);
        // Unknown keys share one bucket. Keep locations up to the point
        // where the reader already assumes a write can reach any use.
        if ((!slotKey.endsWith('.*') || !writesPastCeiling(writes)) && !writes.includes(write)) writes.push(write);
      }
      return values;
    }
    const { qualify, scopedKey, containers, containerSlotIndex } = buildContainerIndex(declared, containerDeclarations, rawUnrootedKeys);
    Object.assign(containerSlotIndex, { programNode, assignWrites: assignStores });
    if (fieldMemberWrites.size) containerSlotIndex.fieldMemberWrites = fieldMemberWrites;
    publishWrittenAliases();
    const plainAliases = publishPlainAliases(aliasValues, recordEscapedContainers, qualify, containers);
    const slotPathMemo = new Map();
    const installedWrappers = [];
    const otherWriteKeys = new Set();
    const otherWrites = new Map();
    for (const [name, rawKeys, value, scopes, write, escape, site = write] of rawSlotWrites) {
      if (escape?.call && ownedStoreTargets.get(escape.call) === escape.argument) continue;
      const key = qualify(name, scopes);
      const keys = foldedStorePath(key, name, rawKeys, write);
      if (spreadReceivers && site && !key && (!isKnownGlobalName(name) || keys.length > 1)) {
        otherWriteKeys.add(keys.at(-1) ?? null);
      }
      if (!key) continue;
      // A local Symbol may name a numeric key. Only the global protocol slot is disjoint from indices.
      if (typeof keys.at(-1) === 'symbol' && declared.resolve('Symbol', scopes) !== undefined) keys[keys.length - 1] = null;
      for (const [root, path] of canonicalSlotPaths(plainAliases, key, keys, slotPathMemo)) {
        // a write that stores what can hold a built-in PROMOTES an inert array-literal binding, as
        // the mutator install below does (`const w = [1]; w[0] = Map`)
        const entry = containers.get(root);
        if (spreadReceivers && site && entry?.literals.some(({ scopes: declScopes }) => valueBoundHas(entry.name, declScopes))) {
          otherWriteKeys.add(path?.at(-1) ?? null);
        }
        if (!entry?.container && !(entry?.arrayLiteral && (write || value && canHoldBuiltIn(value)))) {
          // A captured instance field has no literal slot to resolve, but replacing
          // its method still invalidates the return type of a call through any alias.
          if (site) {
            const slot = containerSlotKey(root, path ?? [null]);
            let writes = otherWrites.get(slot);
            if (!writes) {
              otherWriteKeys.add(path?.at(-1) ?? null);
              otherWrites.set(slot, writes = []);
            }
            if (!writesPastCeiling(writes) && writes.at(-1) !== site) writes.push(site);
          }
          continue;
        }
        // Keep exact write sites for the dominance query; an aliased site also owes a receiver proof.
        // Keep an aliased invocation for scoped builtin proofs, but not for proofs
        // that assume its argument is the queried container's direct spelling.
        if (write && (!path || path.includes(null))) (containerSlotIndex.computedWrites ??= new Set()).add(root);
        const values = writtenSlot(
          containerSlotKey(root, path ?? [null]),
          write,
          root === key || escape?.iteration ? escape : escape?.call ? { ...escape, aliased: true } : null,
        );
        if (write && (root !== key || selectedWrites.has(write))) containerSlotIndex.aliasedWrites.add(write);
        if (value) recordWrittenValue(values, installedWriteValue(value), { unknownSlot: !path || path.includes(null), scopes, qualify });
        // ... and a container a write installs makes the slot a wrapper of it (`propagateWrapperWrites`)
        const held = value && path && !path.includes(null) ? aliasTargetsOf(installedWriteValue(value)).filter(Boolean) : [];
        if (held.length) installedWrappers.push({ name: root, keyPath: path, targets: held, scopes });
      }
    }
    function recordRepositionedContainers() {
      for (const [name, values, scopes, computedKey] of rawRepositioned) {
        const key = qualify(name, scopes);
        if (!key) continue;
        const member = computedKey && foldedStores?.has(key) ? constantStoreKey(computedKey) : null;
        if (member !== null && !SLOT_CHANGING_METHODS.has(member)) continue;
        // a mutator invocation whose arguments can hold a built-in PROMOTES an inert array-literal
        // binding to a container - the install is what makes its slots worth walking
        const installsBuiltIn = values.some(value => canHoldBuiltIn(value));
        for (const [root, path] of canonicalSlotPaths(plainAliases, key, [], slotPathMemo)) {
          const entry = containers.get(root);
          if (!entry?.container && !(installsBuiltIn && entry?.arrayLiteral)) continue;
          const sink = writtenSlot(containerSlotKey(root, extendSlotPath(path ?? [], [null])));
          for (const value of values) if (value) sink.push(value);
        }
      }
    }
    recordRepositionedContainers();
    // Writing next on an iterator instance or another container leaves the shared array iterator intact.
    function writesIteratorPrototype() {
      const aliases = CTOR_ALIAS_INITS.get(programNode);
      const written = WRITTEN_SLOT_VALUES.get(programNode);
      if (!aliases || !written) return true;
      const builtins = CALL_BUILTINS.get(programNode);
      const seen = new Set();
      const slots = { roots: new Map(), slots: new Map(), stop: boundary };
      const pending = [...nextReceivers];
      let paths;
      function receiverOwner(value) {
        const path = syntheticNodeAncestry(programNode, value, paths ??= new Map());
        let up = findEnclosingFunctionLikePath(path);
        while (up?.node.type === 'ArrowFunctionExpression') up = findEnclosingFunctionLikePath(up.parentPath);
        return up?.node;
      }
      function freshConstruction(value) {
        const family = builtins?.get(value)?.namespace;
        if (family) return !!knownBuiltInReturnTypes.constructors[family]?.new?.type
          || family === 'Object' && !value.arguments.length;
        return iteratorValues(value.callee).every(ctor => {
          const types = ctor.type === 'Identifier'
            ? containers.get(qualify(ctor.name, aliasReferenceScopes(aliases, ctor) ?? []))?.literals.map(entry => entry.literal)
            : [ctor];
          return types?.length && types.every(type => CLASS_NODE_TYPES.has(type?.type)
            && !type.superClass && !classMayReplaceInstance(type));
        });
      }
      function prototypeMayReplace(family, key) {
        const root = `${ family }.prototype`;
        return exposedPrototypes?.has(root)
          || rootNames.has(root) && (!prototypeWrites || prototypeWrites.has(null) || prototypeWrites.has(key));
      }
      const nestedFactoryWrites = new Map();
      function nestedFactoryMayChange(key) {
        if (nestedFactoryWrites.has(key)) return nestedFactoryWrites.get(key);
        const changed = rawSlotWrites.some(({ 1: keys, 4: write, 6: site = write }) => {
          if (!site || keys.length < 2 || keys.at(-1) !== key && keys.at(-1) !== null) return false;
          const receiver = unwrapRuntimeExpr(write?.left)?.object;
          if (!isMemberAccessNode(receiver)) return true;
          const slot = chainSlotValues(aliases, receiver, slots, written);
          return slot.outside || !slot.values.length || slot.values.some(value => value.type !== 'ObjectExpression'
            && value.type !== 'ArrayExpression');
        });
        nestedFactoryWrites.set(key, changed);
        return changed;
      }
      function originalIteratorFactory(value, builtin) {
        if (builtin?.namespace || builtin?.returns?.type !== 'Iterator') return false;
        const callee = censusCallPairing(value, programNode)?.callee;
        const key = isMemberAccessNode(callee) && staticMemberKeyName(callee);
        if (!key || otherWriteKeys.has(key) || rawUnrootedKeys.has(key) || nestedFactoryMayChange(key)) return false;
        if (!rootNames.size && !exposedPrototypes?.size) return true;
        function changed(root) {
          if (!root.endsWith('.prototype')) return false;
          const family = root.slice(0, -'.prototype'.length);
          return knownBuiltInReturnTypes.instanceMethods[family]?.[key] === builtin.returns && prototypeMayReplace(family, key);
        }
        return rootNames.values().every(root => !changed(root))
          && (!exposedPrototypes || exposedPrototypes.values().every(root => !changed(root)));
      }
      const classify = REALM_CTOR_REFS.get(programNode);
      function boundary(value) {
        return value.type === 'AwaitExpression' || value.type === 'Identifier' && classify?.(value) === 'maybe';
      }
      function iteratorValues(node) {
        return readValues(aliases, node, new Set(), Infinity, boundary);
      }
      // Await adopts thenables. Only literal fresh results and primitive values exclude the shared prototype.
      function awaitedMayShare(argument) {
        const awaiting = new Set([argument]);
        for (const input of awaiting) {
          for (const value of iteratorValues(input)) {
            const fn = callees?.get(value);
            if (value.type === 'AwaitExpression') awaiting.add(value.argument);
            else if (fn?.async && !fn.generator) {
              for (const returned of calleeReturnValues(fn)) awaiting.add(returned);
            } else if (!PRIMITIVE_LITERAL_TYPES.has(value.type)) {
              const plain = value === input && value.type === 'ObjectExpression' && !value.properties.length;
              if (!plain || prototypeMayReplace('Object', 'then')) return true;
            }
          }
        }
        return false;
      }
      for (const node of pending) {
        if (seen.has(node)) continue;
        seen.add(node);
        for (const value of iteratorValues(node)) {
          if (value.type === 'Identifier' && boundary(value)) return true;
          if (value.type === 'AwaitExpression') {
            if (awaitedMayShare(value.argument)) return true;
            continue;
          }
          const builtin = builtins?.get(value);
          const proto = builtin?.method === 'getPrototypeOf' && (builtin.namespace === 'Object' || builtin.namespace === 'Reflect')
            ? builtin.args[0] : isMemberAccessNode(value) && staticMemberKeyName(value) === '__proto__' && value.object;
          if (proto) {
            if (iteratorValues(proto).some(source => source.type !== 'ArrayExpression'
              && !(source.type === 'NewExpression' && freshConstruction(source)))) return true;
          } else if (isMemberAccessNode(value)) {
            const slot = chainSlotValues(aliases, value, slots, written);
            if (slot.outside) return true;
            pending.push(...slot.values);
          } else if (isCallShape(value)) {
            const fn = callees?.get(value);
            if (fn && !fn.async && !fn.generator) pending.push(...calleeReturnValues(fn));
            else if (builtin?.returns?.type === 'argument') pending.push(builtin.args[0]);
            else if (!fn && !(builtin?.namespace === 'Object' && builtin.method === 'create')
              && !originalIteratorFactory(value, builtin)) {
              const callee = unwrapRuntimeExpr(value.callee);
              if (!isMemberAccessNode(callee) || !callee.computed || wksComputedKeyName(callee.property) !== 'iterator'
                || declared.resolve('Symbol', aliasReferenceScopes(aliases, callee.property.object) ?? []) !== undefined) return true;
              // The intrinsic iterator call makes a new iterator for each array or string.
              if (iteratorValues(callee.object).some(item => {
                const family = item.type === 'ArrayExpression' ? 'Array'
                  : typeof item.value === 'string' || item.type === 'TemplateLiteral' ? 'String' : null;
                return !family || prototypeMayReplace(family, 'Symbol.iterator');
              })) return true;
            }
          } else if (value.type === 'Identifier' || value.type === 'ThisExpression') {
            const receiver = value.type === 'ThisExpression';
            const owner = receiver ? receiverOwner(value) : declared.resolve(value.name, aliasReferenceScopes(aliases, value) ?? []);
            const sites = owner && mutationRoots.spreadCallers?.get(owner);
            if (!sites?.length) return true;
            const index = receiver ? -1 : dropLeadingThisParam(owner.params).findIndex(param => param.name === value.name);
            if (!receiver && index < 0) return true;
            for (const pairing of sites) {
              if (pairing.argsUnknown) return true;
              const arg = receiver ? pairing.thisArg ?? pairing.callee?.object : resolveCallArgument(pairing.args, index);
              if (arg) pending.push(arg);
              else if (receiver || pairing.args.some(part => part?.type === 'SpreadElement')) return true;
            }
          } else if (value.type === 'NewExpression' ? !freshConstruction(value)
            : !(CENSUS_CONTAINER_TYPES.has(value.type) || PRIMITIVE_LITERAL_TYPES.has(value.type)
              || FUNCTION_LIKE_NODE_TYPES.has(value.type))) {
            return true;
          }
        }
      }
      return false;
    }
    function finishIteratorWrites() {
      const nextWritten = nextReceivers && writesIteratorPrototype();
      delete mutationRoots.spreadCallers;
      if (nextWritten) mutationRoots.arrayIteratorNextWritten = true;
      if (!spreadReceivers) return;
      if (nextWritten || otherWriteKeys.has(Symbol.iterator)) mutationRoots.arrayIterationWritten = true;
      if (mutationRoots.arrayIterationWritten || otherWriteKeys.has(null) || rawUnrootedKeys.has('*')) {
        mutationRoots.openKeys = (openKeys ??= new Set()).add('Symbol.iterator');
      }
    }
    if (spreadReceivers || hasForOf && nextReceivers) finishIteratorWrites();
    else delete mutationRoots.spreadCallers;
    // An array installed by assignment has a scoped write record but no
    // declaration entry. Its own iterator does not invalidate unrelated spreads.
    if (otherWrites.size || containerSlotIndex.writes.size) containerSlotIndex.otherSlotWritten = (read, keys, usagePath, adapter) => {
      const iterator = keys.at(-1) === Symbol.iterator;
      if (!iterator && (!otherWrites.size || !otherWriteKeys.has(keys.at(-1)) && !otherWriteKeys.has(null))) return false;
      const binding = adapter.getBinding({ scope: usagePath.scope, name: read.name, path: usagePath, read });
      if (!binding) return false;
      const scopes = aliasReferenceScopes(CTOR_ALIAS_INITS.get(programNode), read);
      const scope = binding.scope?.block ?? binding.scope?.path?.node;
      const lexical = (binding.path?.node ?? binding.node)?.type === 'VariableDeclarator' && binding.kind !== 'var';
      const key = scopes ? qualify(read.name, scopes)
        : scopedKey(read.name, lexical && FUNCTION_LIKE_NODE_TYPES.has(scope?.type) ? scope.body : scope);
      if (!key) return false;
      return canonicalSlotPaths(plainAliases, key, keys, slotPathMemo).some(([root, path]) => {
        if (!path) return true;
        const prefixes = slotPathPrefixes(root, path);
        return prefixes.some((prefix, at) => {
          const slot = at === path.length ? prefix : `${ prefix }.*`;
          const writes = otherWrites.get(slot) ?? (iterator ? containerSlotIndex.writes.get(slot) : null);
          return writes && (writesPastCeiling(writes) || !noReassignmentReachesUsage({
            reassignmentNodes: writes,
            usagePath,
            usageNode: read,
            bindingScopeNode: scope,
          }));
        });
      });
    };
    propagateWrapperWrites({
      writtenContainerSlots,
      containers,
      writtenSlot,
      qualify,
      plainAliases,
      slotPathMemo,
      index: containerSlotIndex,
      installed: installedWrappers,
    });
    return records = { writtenContainerSlots, containers, containerSlotIndex, qualify, plainAliases, slotPathMemo };
  }

  function importedConstructor(entry) {
    return entry && (entry.endsWith('/constructor') || !entry.includes('/') && hasConstructorEntry(entryToGlobalHint(entry)));
  }
  // Two imports of the same module share the constructor; the realm and other package copies do not.
  function recordImportedStores({ owner, name, writes, calls, aliases, containerSlotIndex }) {
    const index = dropLeadingThisParam(owner.params).findIndex(param => param.type === 'Identifier' && param.name === name);
    if (index === -1 || owner.generator) return;
    const keys = new Set();
    for (const { node, prototype } of writes) {
      const key = !prototype && isMemberAccessNode(node) && memberKeyName(node);
      if (hasStaticDefinitionKey(key)) keys.add(key);
    }
    if (!keys.size) return;
    for (const { pairing, call } of calls) {
      const arg = !pairing.argsUnknown && unwrapRuntimeExpr(resolveCallArgument(pairing.args, index));
      if (arg?.type !== 'Identifier' || !importedConstructor(ALIAS_SCOPE_FACTS.get(aliases).pureEntryOf(arg))) continue;
      const [leaf, other] = aliasedValues(aliases, arg, new Set());
      const source = !other && (leaf?.type === 'Identifier'
        ? defaultImportSourcesOf(programNode).get(leaf.name) : requireCallSource(leaf, undefined, programNode));
      if (!source) continue;
      const slots = containerSlotIndex.importedWrites ??= new Map();
      for (const key of keys) {
        let sources = slots.get(key);
        if (!sources) slots.set(key, sources = new Map());
        const sites = sources.get(source);
        if (!sites || !writesPastCeiling(sites)) pushMultimap(sources, source, call);
      }
    }
  }

  // A cyclic importer can call a writer before module initialization. Keep only
  // functions that can write to the realm, including through a supplied parameter.
  function noteDynamicWriter(owner, call, stores, owners) {
    if (stores) {
      let names;
      if (owners) {
        if (owners.every(source => (!source.realm || source.static) && !POSSIBLE_GLOBAL_OBJECTS.has(source))) return;
      } else {
        const open = mutationRoots.openRealmParameters;
        if (!open) return;
        names = collectParamBindingNames(owner.params.filter(param => open.has(param)));
        if (!names) return;
      }
      for (const store of stores) {
        if (store.dynamic && (!names || names.has(store.target.name))) noteDynamicWriter(owner, store.site);
      }
      return;
    }
    // A top-level call needs the guard but has no early entry point.
    const writers = mutationRoots.dynamicRealmWriters ??= new Set();
    if (!owner) return;
    // A parameter initializer runs before the function body. Recover its exact slot
    // only when an early capture is needed.
    writers.add(call && nodeRangeContains(owner, call) && !nodeRangeContains(owner.body, call) ? call : owner);
  }
  function result() {
    const { writtenContainerSlots, containers, containerSlotIndex, qualify } = fileContainerRecords();
    const escapes = ESCAPE_CENSUS.get(programNode);
    let possibleStaticTargets;
    // Only a closed caller can supply a known receiver for a store its spelling did not identify.
    // Use the completed parameter pairs once per written binding, across all its sites.
    if (parameterStores) for (const [owner, stores] of parameterStores) {
      const calls = escapes?.parameterCalls(owner);
      if (!calls?.length) {
        noteDynamicWriter(owner, null, stores);
        continue;
      }
      const params = collectParamBindingNames(owner.params);
      for (const [name, candidates] of Map.groupBy(stores, store => store.target.name)) {
        if (!params?.has(name)) continue;
        const aliases = CTOR_ALIAS_INITS.get(programNode);
        const { pureEntryOf, receiverWrites: written = WRITTEN_SLOT_VALUES.get(programNode) } = ALIAS_SCOPE_FACTS.get(aliases);
        const values = readValues(aliases, candidates[0].target, new Set());
        const owners = values.flatMap(value => {
          const direct = realmGlobalName(programNode, value) ?? possibleRealmSource(programNode, value, pureEntryOf);
          if (direct) return [direct];
          if (!isMemberAccessNode(value) || !written) return [];
          const known = containerSlotIndex.argumentOwners?.get(value);
          if (known) return known;
          const held = chainSlotValues(aliases, value, escapeWalkStateFor(written), written, null, true).values;
          const { root, keys } = memberChainKeys(value);
          const binding = root?.type === 'Identifier' && qualify(root.name, aliasReferenceScopes(aliases, root) ?? []);
          const assigned = binding ? writtenContainerSlots.get(containerSlotKey(binding, keys)) : null;
          const cached = [...held, ...assigned ?? []].map(item => realmGlobalName(programNode, item)
            ?? possibleRealmSource(programNode, item, pureEntryOf)).filter(Boolean);
          (containerSlotIndex.argumentOwners ??= new WeakMap()).set(value, cached);
          return cached;
        });
        const sources = owners.filter(source => typeof source === 'string');
        // A branch may select a different target. Keep it out of the definite writes
        // used by ordinary static reads, including those on imported constructors.
        const writes = candidates.filter(store => !store.branch);
        noteDynamicWriter(owner, null, candidates, owners);
        mutationRoots.uncountedWrite ||= (owners.some(source => source.realm === true) && candidates.some(store => store.globalSlot))
          || (owners.some(source => source.static === true) && candidates.some(store => store.staticSlot))
          || (writes.length !== candidates.length && sources.length > 0
            && (sources.some(source => !POSSIBLE_GLOBAL_OBJECTS.has(source))
              || candidates.some(store => store.branch && store.globalSlot)));
        if (writes.length && values.some(value => (value.type === 'Identifier' || value.type === 'CallExpression')
          && importedConstructor(pureEntryOf(value)))) {
          recordImportedStores({ owner, name, writes, calls, aliases, containerSlotIndex });
        }
        if (!writes.length || !sources.length) continue;
        for (const source of sources) mutationRoots.names.add(source);
        hasMutationShapes = true;
        for (const { site, node } of writes) {
          recordGuardSite(node);
          mutationCandidateNodes?.add(site);
          mutationCandidateNodes?.add(node);
        }
        if (writes.some(write => write.prototype)) for (const source of sources) mutationRoots.names.add(`${ source }.prototype`);
      }
    }
    // Actual arguments of a replaceable method are known only after the callees settle.
    if (escapes?.possibleWriterSources || escapes?.storedConstructors) for (const { node, site, scopes, mutatorCall } of targets) {
      const receiver = unwrapRuntimeExpr(mutatorCall ? node : unwrapRuntimeExpr(node)?.object);
      const prototype = isMemberAccessNode(receiver) && memberKeyName(receiver) === 'prototype';
      const target = prototype ? unwrapRuntimeExpr(receiver.object) : receiver;
      const possible = target?.type === 'Identifier' ? escapes.possibleWriterSources?.(target) : [];
      const sources = target?.type === 'Identifier' ? possible
        : isMemberAccessNode(target) && escapes.storedConstructors && !scopes.some(escapes.unreferencedFunction)
          && escapes.storedConstructors(target, possible);
      if (!sources || !sources.length && !sources.size) continue;
      if (possible?.length || possible?.size) {
        (possibleStaticTargets ??= new WeakMap()).set(receiver, prototype ? Array.from(possible, value => `${ value }.prototype`) : possible);
      }
      for (const source of sources) mutationRoots.names.add(prototype ? `${ source }.prototype` : source);
      recordGuardSite(mutatorCall ?? node);
      hasMutationShapes = true;
      mutationCandidateNodes?.add(site);
      mutationCandidateNodes?.add(node);
    }
    Object.assign(mutationRoots, { exposedPrototypes, guardWrites, openRealmParameters: null });
    // An unresolved call, dynamic key or prototype replacement can affect any inherited read.
    if (prototypeWrites && !prototypeWrites.has('__proto__') && [...prototypeWrites].every(key => typeof key === 'string')) {
      mutationRoots.prototypeKeys = prototypeWrites;
    }
    stampContainers(containers, writtenContainerSlots, containerSlotIndex);
    const census = {
      hasMutationShapes,
      mutationCandidateNodes,
      possibleStaticTargets,
      needsMemberMutationVisitor,
      mutationRoots,
      writtenContainerSlots,
      containerSlotIndex,
    };
    if (guardWrites) GUARD_WRITE_CENSUS.set(mutationRoots, census);
    return census;
  }
  return { visit, prepare, result: withContainerProofs(result) };
}

function hasMutationCandidateShapes(programNode, packages = null) {
  return collectFileCensus(programNode, [mutationShapesReducer(packages)]).hasMutationShapes;
}

// any of the name's containers statically carries the chain's first key (object property or
// class static member); a dynamic key keeps the container in play
function containerHasKey(containers, key) {
  if (!containers) return false;
  // a chain key the cheap gate cannot read (computed const-alias `registry[k]`, dynamic key) keeps
  // every bound container in play - the scoped stage resolves it; a silent `false` here lets a
  // computed-key monkey-patch over a container slot escape before resolution runs
  if (!key) return true;
  for (const container of containers) {
    // an ARRAY container is keyed by INDEX, so its members are ELEMENTS, not named properties. this
    // cheap gate only has to admit the POSSIBILITY - the scoped stage resolves which slot it was. a
    // spread makes every later index unknowable, so it admits everything. load-bearing exactly
    // because a numeric hop RESOLVES: while it did not, the unreadable-key path admitted the shape
    // generously and this branch looked dead
    if (container.type === 'ArrayExpression') {
      if (container.elements.some(element => element?.type === 'SpreadElement')) return true;
      const index = canonicalArrayIndex(key);
      if (index !== null && index < container.elements.length) return true;
      continue;
    }
    const members = container.type === 'ObjectExpression' ? container.properties : container.body?.body;
    if (members) for (const member of members) {
      if (member.type === 'SpreadElement') return true;
      const name = propertyKeyName(member);
      if (name === null || name === key) return true;
    }
  }
  return false;
}

// --- Stage 2: per-site classification (shape only - shadow checks live in the resolver) ---

const OBJECT_MUTATORS = new Set([
  'defineProperty',
  'defineProperties',
  'assign',
]);

const REFLECT_MUTATORS = new Set([
  'defineProperty',
  'deleteProperty',
  'set',
]);

function isBuiltinMutator(member) {
  return member?.namespace === 'Object' && OBJECT_MUTATORS.has(member.method)
    || member?.namespace === 'Reflect' && REFLECT_MUTATORS.has(member.method);
}

// the VariableDeclarator a name is bound by, adapter-agnostic. null for params / non-declarator
// bindings / REASSIGNED bindings - a reassigned name is not resolvable to its init (recording the
// stale init would keep an unrelated read native), mirroring `followConstLiteralAlias`
function bindingDeclarator(name, ctx) {
  const { scope, adapter, path } = ctx;
  if (!adapter.hasBinding({ scope, name, path })) return null;
  const binding = adapter.getBinding({ scope, name, path });
  // a REASSIGNED binding is not a resolvable mutator / source: recording its stale init would
  // keep an unrelated read native. the const idiom is the recorded channel - a documented
  // precision limit (locked by the resolve-node-type mutation pre-pass negatives)
  if (binding?.constantViolations?.length) return null;
  const decl = binding?.node;
  return decl?.type === 'VariableDeclarator' ? decl : null;
}

// every value a bound NAME can hold, read off its declarator through the canonical pattern /
// literal pairer and FANNED over composites - one resolver for both questions asked of a bound
// mutator name (what literal does it select, what namespace method does it hold), which had grown
// a copy each, one of them reading a sequence- or ternary-wrapped source as no value at all
function boundDeclaratorValues(name, ctx) {
  const decl = bindingDeclarator(name, ctx);
  if (!decl) return [];
  const raw = decl.id?.type === 'Identifier'
    ? [decl.init]
    : declaratorSlotValues(decl, name, { ...ctx, resolveKey });
  return flattenBranchingValueNodes(raw.filter(Boolean));
}

// the slot values a PATTERN declarator's name takes: through the call canon where the init is an
// INVOCATION - the pairing the resolvers read, each value at the scope it is spelled in, flattened
// here to the nodes these walkers fan - and the literal pairer otherwise, beside every value the
// file wrote into that slot (this census over-records: a patch through it may land on either)
function declaratorSlotValues(decl, name, ctx) {
  const read = { pattern: decl.id, init: decl.init, name, ctx };
  return [...pairedSlotValues(read).map(value => value.node), ...writtenPatternSlotValues(read)];
}

// Collect the keys that Object.assign or Object.defineProperties can copy from any source
// branch. Only keys held on every branch and never deleted are certain to be copied.
function collectObjectLiteralKeys(node, ctx, keys, definite) {
  const source = unwrapRuntimeExpr(node);
  const literal = followConstLiteralAlias(source, ctx);
  const values = source?.type === 'Identifier' && literal === source
    ? boundDeclaratorValues(source.name, ctx) : flattenBranchingValueNodes([literal]);
  const possible = new Set();
  let common;
  let open = !values.length;
  for (const value of values) {
    if (value?.type !== 'ObjectExpression') {
      common = new Set();
      open = true;
      continue;
    }
    const own = new Set();
    for (const prop of value.properties) {
      const key = prop.type === 'SpreadElement' ? null : mutationKeyName(prop.key, prop.computed, ctx);
      if (key === null) open = true;
      else {
        own.add(key);
        possible.add(key);
      }
    }
    // Copying an accessor runs user code. A getter can remove another own key before its turn.
    if (value.properties.some(prop => prop.kind === 'get')) {
      own.clear();
      open = true;
    }
    common = common ? common.intersection(own) : own;
  }
  if (source?.type === 'Identifier' && updateStoredKeys(source, literal, ctx, possible, common)) open = true;
  for (const key of possible) keys.add(key);
  if (common) for (const key of common) definite.add(key);
  return open;
}

// A call can read a const alias while the array or copy source is written through another name.
function storedOperandReferences(source, literal, ctx) {
  const binding = ctx.adapter.getBinding({ ...ctx, name: source.name, read: source });
  let holder = bindingDeclarationPath(binding);
  if (unwrapRuntimeExpr(holder?.node?.init) !== literal) {
    const path = pathOfNode(ctx.path, literal);
    holder = path && peelTransparentExprAncestorPath(path)?.parentPath;
  }
  if (holder?.node.type !== 'VariableDeclarator' || holder.node.id.type !== 'Identifier'
    || unwrapRuntimeExpr(holder.node.init) !== literal) return {};
  const anchor = { decl: holder.node.id, kind: holder.parentPath.node.kind };
  const refs = ctx.adapter.collectBindingReferences?.(holder, anchor.decl.name, { closed: true });
  if (!refs) return { anchor };
  const pending = [...refs];
  const positions = [];
  let aliases;
  for (const ref of pending) {
    const member = peelTransparentExprAncestorPath(ref)?.parentPath;
    const alias = member?.node;
    if (alias?.type === 'VariableDeclarator' && member.parentPath?.node.kind === 'const'
      && alias.id.type === 'Identifier' && unwrapRuntimeExpr(alias.init) === ref.node && !aliases?.has(alias)) {
      const uses = ctx.adapter.collectBindingReferences?.(member, alias.id.name, { closed: true });
      if (!uses) return { anchor };
      if (!writesPastCeiling(uses) && !writesPastCeiling(pending)) {
        (aliases ??= new Set()).add(alias);
        pending.push(...uses);
        continue;
      }
    }
    positions.push(ref);
  }
  const bindingScopeNode = findNearestVarScopeOwner(holder)?.node ?? null;
  return { positions, anchor, bindingScopeNode };
}

function updateStoredKeys(source, literal, ctx, possible, common) {
  const { positions: refs } = storedOperandReferences(source, literal, ctx);
  if (!refs) {
    common?.clear();
    return true;
  }
  let open = false;
  let deletes;
  let stores;
  for (const ref of refs) {
    if (ref.node === source) continue;
    const member = peelTransparentExprAncestorPath(ref)?.parentPath;
    if (!isMemberAccessNode(member?.node) || unwrapRuntimeExpr(member.node.object) !== ref.node
      || isCalleeReference(peelTransparentExprAncestorPath(member)?.parentPath?.node, member.node)) {
      if (valueIsDroppedAt(ref)) continue;
      open = true;
      common?.clear();
    } else {
      const memberOuter = climbTransparentWrapperPath(member);
      const host = memberOuter.parentPath?.node;
      if (isMemberMutationContext(memberOuter.node, host, memberOuter.parentPath?.parentPath?.node)) {
        const key = mutationKeyName(member.node.property, member.node.computed, { ...ctx, path: member, scope: member.scope });
        if (key === null) {
          open = true;
          if (host?.operator === 'delete') common?.clear();
        } else {
          possible.add(key);
          if (host?.operator === 'delete') {
            common?.delete(key);
            pushMultimap(deletes ??= new Map(), key, host);
          } else (stores ??= new Set()).add(key);
        }
      }
    }
  }
  if (!open && deletes) for (const [key, writes] of deletes) {
    if (!stores?.has(key) && reassignmentDominatesUsage({ reassignmentNodes: writes, usagePath: ctx.path, adapter: ctx.adapter })) {
      possible.delete(key);
    }
  }
  return open;
}

// Reflect.set writes a data property on its explicit receiver. Every other mutator uses its first operand.
function mutatorTarget(method, args) {
  return method === 'set' && args.length > 3 ? args[3] : args[0];
}

const MINTED_CAPITALIZED_NAME = /^_+[A-Z]/;

function isGlobalSlotName(name) {
  // the polyfillable names come from the compat data - letter case alone lost every lowercase
  // global (`parseInt`, `queueMicrotask`, `structuredClone`, `atob`), which usage-pure would then
  // substitute over the user's own replacement. the capitalized arm stays beside it: a global the
  // data does not catalogue still names a slot, and over-recording one only degrades a narrow
  return isKnownGlobalName(name) || (name[0] >= 'A' && name[0] <= 'Z');
}

// a bare reassignment-shaped write of an UNBOUND global name (`Promise = Bluebird`,
// `Promise++`, `[Promise] = arr` - sloppy scripts and modules both write the EXISTING global
// slot) replaces the slot exactly like `globalThis.Promise = ...`; without the record
// usage-pure substitutes the pristine ponyfill over the live override. a locally bound name
// is an ordinary variable write (the read side resolves the local); the capitalized /
// proxy-name heuristic mirrors the cheap gate so implicit sloppy-mode globals
// (`counter = 1`) stay out of the set.
function bareGlobalSlotEntry(node, ctx) {
  if (node?.type !== 'Identifier' || NON_WRITABLE_VALUE_GLOBALS.has(node.name)) return null;
  if (!isGlobalSlotName(node.name)) return null;
  if (ctx.adapter.hasBinding({ scope: ctx.scope, name: node.name, path: ctx.path })) return null;
  return { globalSlotKey: node.name };
}

// an unbound DIRECT proxy-global name (`globalThis` / `self` / ...) - the receiver shape the
// identity self-copy detection below trusts; aliases and hops stay out (recording is the safe
// direction there). so a pattern copy off a sequence or a decided fallback (`({ Promise } = (0, globalThis))`,
// `globalThis ?? {}`) keeps the slot native and later reads raw, while its flat twin puts the polyfill - accepted
function isBareProxyGlobalName(node, ctx) {
  return node?.type === 'Identifier' && POSSIBLE_GLOBAL_OBJECTS.has(node.name)
    && !ctx.adapter.hasBinding({ scope: ctx.scope, name: node.name, path: ctx.path });
}

// identity SELF-COPY writes assign a slot its own current value - `({ Promise } = globalThis)`
// (the self-restore idiom) and the flat twin `Promise = globalThis.Promise`, each a leaf writing the slot
// its read names (`writeTargetsReadSlot`). the value cannot change, so there is NO mutation to record:
// the read side keeps the pristine flatten / substitution (polyfill always wins), uniform with the
// lowercase and declaration forms of the same idiom. only top-level DEFAULT-LESS same-key props of a
// direct proxy-name receiver qualify - a default (`{ Promise = shim }`) installs a foreign value on the
// absent slot, a rest/array element copies a different value, and alias/hop receivers stay recorded
function identitySelfCopyLeaves(target, rhs, ctx) {
  const out = new Set();
  if (target?.type !== 'ObjectPattern' || !isBareProxyGlobalName(rhs, ctx)) return out;
  const { properties } = target;
  if (properties) for (const p of properties) {
    if (p.type !== 'Property' && p.type !== 'ObjectProperty') continue;
    const value = unwrapRuntimeExpr(p.value);
    if (value?.type !== 'Identifier') continue;
    if (writeTargetsReadSlot(value, { ...ctx, objectName: rhs.name, keyName: propertyKeyName(p) })) out.add(value);
  }
  return out;
}

// the proxy receiver NAME behind an identity flat copy (`X = globalThis.X` -> 'globalThis'),
// null when the write is not an identity copy
function identityFlatCopySource(target, rhs, ctx) {
  if (rhs?.type !== 'MemberExpression' && rhs?.type !== 'OptionalMemberExpression') return null;
  const obj = unwrapRuntimeExpr(rhs.object);
  if (!isBareProxyGlobalName(obj, ctx)) return null;
  return writeTargetsReadSlot(target, { ...ctx, objectName: obj.name, keyName: memberKeyName(rhs) }) ? obj.name : null;
}

// all bare slot writes an ASSIGNMENT TARGET position can hold: a flat identifier or bare
// identifier leaves of a destructure pattern (`[Promise] = arr` - each is the same slot
// write as its flat twin). member leaves are classified by the member visitor, not here.
// `rhs` (value-preserving assignment forms only) feeds the identity self-copy exemption; a
// skipped identity is PENDED, not dropped - the finalize pass re-records it if the file
// turns out to mutate the trusted proxy receiver's own slot (`self = fake`)
function bareSlotWriteEntries(target, ctx, rhs = null) {
  const bare = bareGlobalSlotEntry(target, ctx);
  if (bare) {
    const source = identityFlatCopySource(target, rhs, ctx);
    if (!source) return [bare];
    ctx.pendingIdentitySkips?.push({ proxyName: source, slotKey: target.name });
    return [];
  }
  if (!isDestructurePattern(target)) return [];
  const identity = identitySelfCopyLeaves(target, rhs, ctx);
  const out = [];
  walkPatternIdentifiers(target, id => {
    const entry = bareGlobalSlotEntry(id, ctx);
    if (!entry) return;
    if (identity.has(id)) ctx.pendingIdentitySkips?.push({ proxyName: rhs.name, slotKey: id.name });
    else out.push(entry);
  });
  return out;
}

// delete / update / assignment classify from the HOST side with a
// DOWNWARD wrapper peel - parent-side hops can't see through stacked wrappers
// (`delete ((Map.groupBy))`, `delete (Map.groupBy as any)`), the peel depth is unbounded;
// the member visitor routes its bare non-`=` sites here too, so the unreadable-key rules
// live in ONE place: such a key (`Array[k] = v`) could name ANY member and deopts the
// receiver whole, EXCEPT under a logical-install operator (see `isLogicalInstallOp`)
function memberMutationEntry(slot, ctx, operator = null) {
  const member = unwrapRuntimeExpr(slot);
  if (member?.type !== 'MemberExpression' && member?.type !== 'OptionalMemberExpression') return [];
  // A key cannot contribute when its receiver names no global. Reuse the handler's
  // target resolution; logical installs keep the early unknown-key gate below.
  if (!isLogicalInstallOp(operator)) {
    const { names, receiverDeopts } = ctx.resolveTarget(member.object, ctx.path);
    if (!names.length && !receiverDeopts.length) return [];
  }
  const key = mutationKeyName(member.property, member.computed, ctx);
  const keys = key !== null ? [key] : ctx.typeGuard && member.computed
    ? CENSUS_KEY_NAMES.get(ctx.programNode)?.(member.property) ?? null : null;
  if (!keys && isLogicalInstallOp(operator)) return [];
  return [{ targetNode: member.object, keys }];
}

// logical-INSTALL writes (`globalThis[k] ||= {}` - the namespace-init idiom) can never replace
// a LIVE value, so an unreadable key does not deopt the receiver whole; the absent-slot install
// stays the accepted precision limit the logical-assign warning gate documents. replacing
// operators (`=`, `&&=`, arithmetic compounds) and delete / update forms deopt
function isLogicalInstallOp(operator) {
  return operator === '||=' || operator === '??=';
}

// `{ targetNode, keys }` entries for a mutation-shaped node; the Object / Reflect callee name
// resolves through the shadow-aware read canon, so a local `Object` twin classifies nothing.
function classifyMutationSite(path, ctx) {
  const { node } = path;
  if (node.type === 'UnaryExpression') {
    return node.operator === 'delete' ? memberMutationEntry(node.argument, ctx) : [];
  }
  if (node.type === 'UpdateExpression') {
    const entries = memberMutationEntry(node.argument, ctx);
    if (entries.length) return entries;
    // `Promise++` is a read-modify-WRITE of the same slot the bare `=` form writes
    const bare = bareGlobalSlotEntry(unwrapRuntimeExpr(node.argument), ctx);
    return bare ? [bare] : [];
  }
  if (node.type === 'AssignmentExpression') {
    const entries = memberMutationEntry(node.left, ctx, node.operator);
    if (entries.length) return entries;
    const rhs = VALUE_FLOW_ASSIGN_OPS.has(node.operator) ? unwrapRuntimeExpr(node.right) : null;
    return bareSlotWriteEntries(unwrapRuntimeExpr(node.left), ctx, rhs);
  }
  // a bare for-x LHS (`for (Promise of xs)`, `for ([Promise] of xs)`) assigns the slot on
  // every iteration; a VariableDeclaration LHS binds locally and falls out of the helper
  if (node.type === 'ForOfStatement' || node.type === 'ForInStatement') {
    return bareSlotWriteEntries(unwrapRuntimeExpr(node.left), ctx);
  }
  if (isMemberAccessNode(node)) {
    const target = climbTransparentWrapperPath(path);
    const { parent } = target;
    // The full pass visits the host of a wrapped update, delete or compound assignment.
    // A predicate query can have only the target path, as can a pattern leaf.
    const writes = target === path || ctx.typeGuard ? isMemberMutationContext : isMemberWriteOnlyContext;
    return writes(target.node, parent, target.parentPath?.parent)
      ? memberMutationEntry(node, ctx, parent?.type === 'AssignmentExpression' ? parent.operator : null)
      : [];
  }
  if (node.type !== 'CallExpression' && node.type !== 'OptionalCallExpression') return [];
  return classifyMutatorCall(node, ctx);
}

// mutator CALL forms (`Object.defineProperty` / `Object.assign` / `Reflect.set` / extracted or
// computed spellings), split from the statement dispatcher above
function classifyMutatorCall(node, ctx) {
  const pairing = CENSUS_PAIRINGS.get(node);
  if (pairing?.resolvedMutator) {
    const { namespace, method, args = pairing.args } = pairing.resolvedMutator;
    return mutatorEntries(namespace, method, args, ctx, true);
  }
  // Check the arguments and method name before resolving the namespace through scope.
  if (!node.arguments?.length) return [];
  const { callee, args: original, argsUnknown } = mutationCallArguments(node, ctx);
  if (argsUnknown || !original.length) return [];
  let pairs;
  if (isMemberAccessNode(callee)) {
    const method = mutationKeyName(callee.property, callee.computed, ctx);
    if (method !== null && !OBJECT_MUTATORS.has(method) && !REFLECT_MUTATORS.has(method)) return [];
    const builtin = CALL_BUILTINS.get(ctx.programNode)?.get(node);
    const namespace = peeledNamespaceName(callee.object, ctx) ?? (builtin?.method === method ? builtin?.namespace : null);
    pairs = namespace ? [{ namespace, method }] : [];
  } else pairs = bareCalleeStaticPairs(callee, ctx);
  return pairs.flatMap(({ namespace, method }) => mutatorEntries(namespace, method, original, ctx));
}

function mutationCallArguments(node, ctx = null) {
  const callee = peelToBareExpr(node.callee);
  const key = isMemberAccessNode(callee) && memberKeyName(callee);
  if (key !== 'call' && key !== 'apply' && callee?.type !== 'CallExpression') return { callee, args: node.arguments };
  return callPairing(node, null, ctx ? {
    nameIsShadowed: name => ctx.adapter.hasBinding({ scope: ctx.scope, name, path: ctx.path }),
  } : {});
}

// Both apply invokers read their argument list by index, regardless of its iterator.
function mutatorArgumentList(pairing) {
  return pairing.arrayLike ? [{ type: 'SpreadElement', argument: pairing.arrayLike, arrayLike: true }] : pairing.args;
}

function indexedApplyMutator(builtin, pairing) {
  const list = pairing.arrayLike;
  return list?.type === 'Identifier' && (builtin.method === 'set' || builtin.method === 'assign')
    ? { ...builtin, args: mutatorArgumentList(pairing) } : null;
}

// The iterator protocol calls the generator without arguments. Keep the yield operands
// at their own paths, including a delegate's literal elements and reads of generator defaults.
function iteratorOperands(value, program) {
  const fn = unwrapRuntimeExpr(value);
  if (!FN_NODE_TYPES.has(fn?.type) || fn.async) return null;
  if (!fn.generator) {
    const call = unwrapRuntimeExpr(singleReturnBodyExpression(fn.body));
    const member = isCallShape(call) && unwrapRuntimeExpr(call.callee);
    if (!isMemberAccessNode(member) || memberReadKeyName(member) !== 'values'
      || !usesNativeArrayMethod(program, 'values') || !ordinaryArrayIteration(program, false)) return null;
    return arrayLiteralIterableElements(member.object);
  }
  const values = [];
  for (const statement of fn.body.body) {
    const yielded = statement.expression;
    if (yielded?.type !== 'YieldExpression') return null;
    if (!yielded.delegate) values.push(yielded.argument);
    else {
      const delegated = arrayLiteralIterableElements(yielded.argument);
      if (!delegated || !ordinaryArrayIteration(program, false)) return null;
      values.push(...delegated);
    }
  }
  return values;
}

// A second pass may see either the individual symbol or the entire Symbol namespace.
function pureIteratorKey(key, entryOf) {
  if (key?.type === 'Identifier') return entryOf(key) === 'symbol/iterator';
  return isMemberAccessNode(key) && memberKeyName(key) === 'iterator' && key.object.type === 'Identifier'
    && entryToGlobalHint(entryOf(key.object)) === 'Symbol';
}

function rawWellKnownKey(key, scope) {
  const name = wksComputedKeyName(key);
  return name && !scope.declarations.declares('Symbol', scope.referenceScopes.get(key.object) ?? []) ? name : null;
}

// Select the iterator installed before this use. A conditional store keeps the
// ordinary array as another possible source. Indexed apply never asks this question.
function visibleIteratorOperands(source, array, ctx, raw = null) {
  const { programNode, path, adapter } = ctx;
  const stores = ESCAPE_CENSUS.get(programNode)?.arrayIteratorStores;
  if (RECORDED_MUTATION_ROOTS.get(programNode)?.arrayIteratorNextWritten) {
    return { alternatives: [], complete: false, nextOnly: !stores };
  }
  if (!stores) return null;
  const aliases = CTOR_ALIAS_INITS.get(programNode);
  const { pureEntryOf } = ALIAS_SCOPE_FACTS.get(aliases);
  const alternatives = [];
  const ownSites = new Set();
  let definite = false;
  let matched = false;
  let unknown = false;
  let unordered = false;
  let ownCandidate = false;
  let ownInstalled = false;
  const reader = findNearestVarScopeOwner(path)?.node;
  function iteratorKey(key, at) {
    return raw ? rawWellKnownKey(key, raw) : computedKeyWellKnownSymbolName({ keyNode: key, path: at, scope: at.scope, adapter });
  }
  function restoresOriginal(value, local) {
    const read = value.type === 'Identifier' && (raw ? heldOwner(value, raw).owner
      : unwrapRuntimeExpr(bindingDeclarator(value.name, local)?.init));
    const original = isMemberAccessNode(read) && read.computed
      && iteratorKey(read.property, local.path) === 'iterator'
      ? read.object : isCallShape(read) && read.callee.type === 'Identifier'
        && pureEntryOf(read.callee) === 'get-iterator-method' && read.arguments[0];
    return original && mayBeArrayPrototype(programNode, aliases, original, true)
      && stores.every(({ site }) => provablyPrecedes(read, site));
  }
  for (const { site: write, key: symbol, receiver: target, value } of stores) {
    if (!target) continue;
    const receiver = unwrapRuntimeExpr(target);
    const owner = raw ? raw.sourcePath(receiver) : mutatorOperandPath(path, receiver);
    if (iteratorKey(symbol, owner) !== 'iterator'
      && !pureIteratorKey(symbol, pureEntryOf) && !(symbol.type === 'Identifier' && aliases.has(symbol.name)
        && readValues(aliases, symbol, new Set(), ALIAS_CHAIN_DEPTH).some(alias => pureIteratorKey(alias, pureEntryOf)))) continue;
    const local = { ...ctx, scope: owner.scope, path: owner };
    const literal = raw ? heldOwner(receiver, raw).owner ?? receiver : followConstLiteralAlias(receiver, local);
    const own = literal === array;
    const relevant = own || mayBeArrayPrototype(programNode, aliases, receiver);
    if (own) ownSites.add(write);
    matched ||= relevant;
    if (noReassignmentReachesUsage({ reassignmentNodes: [write], usagePath: path, bindingScopeNode: programNode, usageNode: source })
      || !own && ownInstalled && relevant
      || !relevant && (literal.type === 'ArrayExpression' || literal.type === 'ObjectExpression')) continue;
    if (!relevant || findNearestVarScopeOwner(owner)?.node !== reader) unordered = true;
    if (!value) {
      unknown = true;
      matched = true;
      definite = false;
      if (own) ownInstalled = false;
      continue;
    }
    const dominates = !unordered && (own || mayBeArrayPrototype(programNode, aliases, receiver, true))
      && reassignmentDominatesUsage({ reassignmentNodes: [write], usagePath: path, beforeNode: source, adapter });
    if (dominates) {
      // A prototype store cannot replace an array's own iterator.
      if (own || !ownCandidate) {
        alternatives.length = 0;
        unknown = false;
      }
      if (own) ownInstalled = true;
      definite = true;
    }
    ownCandidate ||= own;
    const yielded = iteratorOperands(value, programNode);
    if (yielded) alternatives.push(yielded);
    else {
      definite = false;
      if (!restoresOriginal(value, local)) unknown = true;
    }
  }
  return matched ? { alternatives, ownSites, definite: definite && !unordered && !unknown, complete: !unknown } : null;
}

function usesNativeArrayMethod(program, key) {
  const roots = RECORDED_MUTATION_ROOTS.get(program);
  return roots && !roots.exposedPrototypes?.has('Array.prototype')
    && !(roots.names.has('Array.prototype') && (!roots.prototypeKeys || roots.prototypeKeys.has(key) || roots.prototypeKeys.has(null)));
}

function ordinaryArrayIteration(program, unknownWrites = true) {
  const roots = RECORDED_MUTATION_ROOTS.get(program);
  const keys = roots?.openKeys;
  // A spread supplying the key can open its own write before that call has executed.
  return roots && (!roots.open || keys && (!unknownWrites || !keys.has(null)) && !keys.has('Symbol.iterator'))
    && !roots.exposedPrototypes?.has('Array.prototype')
    && (!roots.names.has('Array.prototype') || roots.prototypeKeys && !roots.prototypeKeys.has('Symbol.iterator'));
}

function spreadReceiverVariants(method, source, values, uncertain, optional, program) {
  if (method !== 'set' || values.length >= 4) return null;
  // An opaque iterator can omit or redirect the receiver. Keep the default target possible.
  uncertain.add(values[0]);
  if (values.length !== 3 || optional || !getFallbackBranchSlots(source)) return null;
  // Only the first item of each literal arm can supply the fourth argument.
  const arms = flattenBranchingValueNodes([source]);
  const variants = arms.filter(arm => arm.type === 'ArrayExpression' && arm.elements[0]?.type !== 'SpreadElement')
    .map(arm => arm.elements.slice(0, 1));
  if (!variants.length) return null;
  if (variants.length === arms.length && variants.every(arm => arm.length) && ordinaryArrayIteration(program)) {
    // Every arm supplies a receiver. Use one as the main argument list.
    values.push(variants.pop()[0]);
  }
  return { start: 3, end: values.length, variants };
}

// A simple local function returning the length cannot alter its array argument.
function readsOnlyArrayLength(call, argument, ctx) {
  if (call?.node.type !== 'CallExpression' || !call.node.arguments.includes(argument)) return false;
  const invoked = unwrapRuntimeExpr(call.node.callee);
  const binding = invoked?.type === 'Identifier' && ctx.adapter.getBinding({
    scope: call.scope,
    name: invoked.name,
    path: call,
    read: invoked,
  });
  const fn = binding && !binding.constantViolations?.length && (binding.node?.init ?? binding.node);
  const read = calleeParameterMemberRead(fn);
  return read && call.node.arguments[read.paramIndex] === argument && memberReadKeyName(read.member) === 'length';
}

// A second pass sees the same mutator called through its imported instance selector.
function arraySelectorArguments(call, receiver, ctx) {
  if (!isCallShape(call?.node)) return null;
  const pairing = censusCallPairing(call.node);
  if (pairing.thisArg !== receiver) return null;
  const callee = unwrapRuntimeExpr(pairing.callee);
  const selector = callee?.operator === '||' && callee.right.value === 0 ? unwrapRuntimeExpr(callee.left) : callee;
  const entry = isCallShape(selector) && selector.callee.type === 'Identifier'
    && ALIAS_SCOPE_FACTS.get(CTOR_ALIAS_INITS.get(ctx.programNode))?.pureEntryOf(selector.callee);
  return entry && entry.includes('instance/') && ARRAY_REPOSITIONING_METHODS.has(kebabToCamel(entry.split('/').at(-1)))
    ? pairing.args : null;
}

function appendArrayParameterUses(call, ref, ctx, positions, followed) {
  if (!isCallShape(call?.node) || literalGuardSkips(call)) return;
  const fn = CALL_CALLEES.get(ctx.programNode)?.get(call.node);
  const index = call.node.arguments.indexOf(ref);
  const param = fn && dropLeadingThisParam(fn.params)[index];
  if (param?.type !== 'Identifier' || fn.generator || followed.has(param) || writesPastCeiling(positions)) return;
  followed.add(param);
  const body = mutatorOperandPath(ctx.path, fn.body);
  const uses = ctx.adapter.collectBindingReferences?.(body, param.name, { closed: true });
  if (uses && !writesPastCeiling(uses)) positions.push(...uses);
}

function ordinaryArrayRead(program) {
  const roots = RECORDED_MUTATION_ROOTS.get(program);
  return !!roots
    && !roots.names.has('Array.prototype') && !roots.names.has('Object.prototype')
    && !roots.exposedPrototypes?.has('Array.prototype') && !roots.exposedPrototypes?.has('Object.prototype');
}

// A changed list can supply values from indexed writes, mutating methods or a closed local caller.
function storedArrayOperands(source, array, elements, ctx, operandContext, { method, start = 0, arrayLike, loop, skipIteratorSites } = {}) {
  const { positions, anchor, bindingScopeNode } = storedOperandReferences(source, array, ctx);
  const operands = new Set(elements);
  if (!positions) return { operands, changed: true, open: true, keyChanged: false, loopWrite: false };
  const followed = new Set();
  let changed = false;
  let open = false;
  let keyChanged = false;
  let loopWrite = false;
  function addOperands(items) {
    let spread = false;
    for (const item of items) {
      if (item.type !== 'SpreadElement') operands.add(item);
      else {
        spread = true;
        const spreadArray = followConstLiteralAlias(item.argument, operandContext(item.argument));
        arrayLiteralIterableElements(spreadArray)?.forEach(value => operands.add(value));
      }
    }
    return spread;
  }
  for (const ref of positions) {
    const inBody = loop && nodeRangeContains(loop.body, ref.node);
    if (ref.node === source || valueIsDroppedAt(ref) || literalGuardSkips(ref)
      || !inBody && provablyPrecedes(source, ref.node) && noReassignmentReachesUsage({
        reassignmentNodes: [ref.node],
        usagePath: ctx.path,
        usageNode: source,
        bindingScopeNode: bindingScopeNode ?? ctx.programNode,
        bindingAnchor: anchor,
      })) continue;
    const argument = peelTransparentExprAncestorPath(ref);
    const member = argument.parentPath;
    if (member?.node.type === 'SpreadElement' || readsOnlyArrayLength(member, argument.node, ctx)) continue;
    const selected = arraySelectorArguments(member, argument.node, ctx);
    if (selected) {
      open = addOperands(selected) || open;
      changed = keyChanged = true;
      loopWrite ||= !!inBody;
      continue;
    }
    const memberOuter = member && climbTransparentWrapperPath(member);
    const use = memberOuter?.parentPath?.node;
    if (isMemberAccessNode(member?.node) && unwrapRuntimeExpr(member.node.object) === ref.node) {
      const key = staticMemberKeyName(member.node) ?? member.node.property?.value ?? null;
      const index = canonicalArrayIndex(key);
      const indexed = index !== null && index < 0xFFFFFFFF;
      const written = isMemberMutationContext(memberOuter.node, use, memberOuter.parentPath?.parentPath?.node);
      const called = isCallShape(use) && unwrapRuntimeExpr(use.callee) === member.node;
      const tagged = isTaggedTemplateTagPosition(use, member.node);
      if (!written && !called && !tagged && key !== '__proto__'
        && (key === 'length' || indexed || ordinaryArrayRead(ctx.programNode))) continue;
      if (use?.type === 'AssignmentExpression' && use.left === memberOuter.node) {
        if (member.node.computed && computedKeyWellKnownSymbolName({
          keyNode: member.node.property,
          path: member,
          scope: member.scope,
          adapter: ctx.adapter,
        }) === 'iterator') {
          if (arrayLike || skipIteratorSites?.has(use)) continue;
          keyChanged = true;
          const yielded = iteratorOperands(use.right, ctx.programNode);
          if (!yielded) open = true;
          else yielded.forEach(value => operands.add(value));
        } else if (key === '__proto__') {
          open = true;
        } else {
          if (key !== null && key !== 'length' && !indexed) continue;
          // An isolated value replacement keeps the slots in place. Another edit can still move this value.
          operands.add(use.right);
          if (method === 'set' && indexed && start + index === 2 && index < elements.length) continue;
          if (key === null || key === 'length' || start + index === 1) keyChanged = true;
        }
      } else if (called || tagged) {
        keyChanged = true;
        open = addOperands(called ? use.arguments : use.quasi.expressions) || open;
        if (tagged && !ordinaryArrayRead(ctx.programNode)) open = true;
      } else open = true;
    } else {
      appendArrayParameterUses(member, argument.node, ctx, positions, followed);
      open = true;
    }
    changed = true;
    loopWrite ||= !!inBody;
  }
  return { operands, changed, open, keyChanged, loopWrite };
}

function expandMutatorArguments(args, operandContext, uncertain, method, iterators, assignOpen = null) {
  const values = [];
  let optional;
  const choices = [];
  const uncertainSpreads = [];
  const observedWidth = method === 'set' ? 4 : method === 'assign' ? 1 : 3;
  let openTargets;
  let openKey = false;
  let copySources;
  // A changed argument list can move or drop any item. Keep the possible owners and
  // copy sources without reconstructing positions, mutation order or array lengths.
  function appendStoredArray(source, array, elements, ctx, arrayLike, separateReceiver) {
    const start = values.length;
    const options = { method, start, arrayLike };
    const { operands, changed, open, keyChanged } = storedArrayOperands(source, array, elements, ctx, operandContext, options);
    values.push(...elements);
    if (!changed) return;
    if (open) for (let i = 0; i < Math.max(0, 4 - start); i++) operands.add(receiverSlotRead(source, String(i)));
    if (start <= 1 && (keyChanged || open)) openKey = true;
    openTargets ??= new Set();
    if (start) openTargets.add(values[0]);
    for (const value of operands) {
      if (assignOpen) (copySources ??= new Set()).add(value);
      if (start < (assignOpen ? 1 : 4)) openTargets.add(value);
    }
    if (separateReceiver) uncertain.add(values[0]);
    uncertainSpreads.push([start, elements.length]);
  }
  for (const arg of args) {
    if (arg?.type !== 'SpreadElement') values.push(arg);
    else {
      const source = peelToBareExpr(arg.argument);
      const ctx = operandContext(source);
      const array = followConstLiteralAlias(source, ctx);
      const elements = array?.type === 'ArrayExpression' && positionalElements(array.elements);
      const separateReceiver = method === 'set' && values.length === 3 && !arg.arrayLike;
      const iterator = elements && !arg.arrayLike ? visibleIteratorOperands(source, array, ctx) : null;
      if (iterator) iterators.set(arg, iterator.complete);
      if (iterator?.definite && iterator.alternatives.length === 1) {
        values.push(...iterator.alternatives[0]);
        continue;
      }
      if (iterator?.alternatives.length) choices.push({
        start: values.length,
        end: values.length + elements.length,
        variants: iterator.alternatives,
      });
      if (!elements) {
        const receivers = spreadReceiverVariants(method, source, values, uncertain, optional, ctx.programNode);
        if (!receivers) break;
        optional = receivers;
      } else if (source === array || method !== 'assign' && literalIsFreshAtRead(source, array, ctx)) {
        if (method && !arg.arrayLike && values.length < (method === 'set' ? 3 : observedWidth) && elements.length
          && !ordinaryArrayIteration(ctx.programNode, false)) uncertainSpreads.push([values.length, elements.length]);
        if (separateReceiver && elements.length && !ordinaryArrayIteration(ctx.programNode) && !optional) {
          uncertain.add(values[0]);
          optional = { start: values.length, end: values.length + elements.length, variants: [[]] };
        }
        values.push(...elements);
      } else appendStoredArray(source, array, elements, ctx, arg.arrayLike, separateReceiver);
    }
  }
  const lists = [values];
  if (optional) choices.push(optional);
  for (const { start, end, variants } of choices) for (const list of variants) {
    lists.push([...values.slice(0, start), ...list, ...values.slice(end)]);
  }
  // A spread can end before a following explicit operand. Keep the suffix in its original order.
  for (const [start, length] of uncertainSpreads.toReversed()) {
    for (const list of lists.slice()) if (list.length >= observedWidth) {
      for (let keep = 0; keep < Math.min(length, observedWidth - start); keep++) {
        lists.push([...list.slice(0, start + keep), ...list.slice(start + length)]);
      }
    }
  }
  if (openTargets) {
    for (const list of lists) {
      if (copySources) {
        openTargets.add(list[0]);
        for (const source of list.slice(1)) copySources.add(source);
      } else for (const node of list) openTargets.add(node);
    }
    if (copySources) {
      for (const target of openTargets) if (target) assignOpen.targets.add(target);
      for (const source of copySources) assignOpen.sources.add(source);
    } else for (const target of openTargets) if (target) {
      if (values[1]) lists.push([target, values[1]]);
      if (openKey || !values[1]) lists.push([target]);
    }
  }
  return lists;
}

// A moved operand can stand inside a nested generator or block. Statement ancestry alone
// does not reach the generator's scope; an operand still inside the use keeps its cheap path.
function mutatorOperandPath(path, value) {
  const read = lookupReadPath(path, value);
  return read === path ? path : pathOfNode(read, value) ?? read;
}

function movedOperandContext(ctx, value, bound = false) {
  const path = (bound || value && (value.start < ctx.path.node.start || value.end > ctx.path.node.end))
    && mutatorOperandPath(ctx.path, value);
  return path && path !== ctx.path ? { ...ctx, scope: path.scope, path } : ctx;
}

// Collect shared Object.assign source keys once across all possible open targets to keep expansion linear.
function appendAssignOpenEntries(entries, assignOpen, operandContext) {
  const keys = new Set();
  const definite = new Set();
  let open = false;
  for (const source of assignOpen.sources) {
    if (collectObjectLiteralKeys(source, operandContext(source, true), keys, definite)) open = true;
  }
  const allKeys = keys.size ? [...keys] : null;
  for (const targetNode of assignOpen.targets) {
    if (allKeys) entries.push({ targetNode, keys: allKeys, possible: true });
    if (open) entries.push({ targetNode, keys: null, possible: true });
  }
}

function mutatorEntries(namespace, method, args, ctx, bound = false) {
  // Bound sources can come from different scopes, even within a single Object.assign call.
  function operandContext(value, isBound = bound) {
    return movedOperandContext(ctx, value, isBound);
  }
  if (args.some(arg => arg?.type === 'SpreadElement')) {
    const uncertain = new Set();
    const iterators = new Map();
    const assignOpen = namespace === 'Object' && method === 'assign' ? { targets: new Set(), sources: new Set() } : null;
    const lists = expandMutatorArguments(args, operandContext, uncertain, namespace && method, iterators, assignOpen);
    const entries = lists.flatMap(list => mutatorEntries(namespace, method, list, ctx, true));
    if (assignOpen?.targets.size) appendAssignOpenEntries(entries, assignOpen, operandContext);
    // An in-file replacement of the array iteration protocol can supply a receiver
    // that never occurs in the spread literal. Indexed apply does not use that protocol.
    const roots = RECORDED_MUTATION_ROOTS.get(ctx.programNode);
    const changed = roots?.arrayIterationWritten || roots?.names.has('Array.prototype')
      && (!roots.prototypeKeys || roots.prototypeKeys.has('Symbol.iterator'));
    const spread = args.findIndex(arg => arg?.type === 'SpreadElement' && !arg.arrayLike && (iterators.get(arg) === false
      || changed && !iterators.has(arg)));
    if (method && spread !== -1 && (method === 'assign' || spread < (method === 'set' ? 4 : 1))) {
      if (method === 'assign' && spread > 0) entries.push({ targetNode: args[0], keys: null, possible: true });
      else {
        const key = spread > 1 ? mutationKeyName(args[1], true, operandContext(args[1])) : null;
        entries.push({ iteratedReceiver: true, keys: key === null ? null : [key], possible: true });
      }
    }
    for (const entry of entries) {
      if (lists.length > 1 || assignOpen?.targets.size || uncertain.has(entry.targetNode)) entry.possible = true;
    }
    return entries;
  }
  if (!args[0]) return [];
  if (!namespace) {
    // An extracted method of an unknown `this` can replace predicates on the
    // constructor handed to it, even when the call never spells their keys.
    return args.map(targetNode => ({ targetNode, predicatesOnly: true }));
  }
  // the mutator NAME itself is unreadable (`Object[m](Array, ...)`, an extracted `const fn =
  // Object[m]`): it can be any mutator, so every argument that can host a mutation deopts
  // whole - including a possible `Reflect.set` receiver slot
  if ((namespace === 'Object' || namespace === 'Reflect') && method === null) {
    const entries = [{ targetNode: args[0], keys: null }];
    if (args[3]) entries.push({ targetNode: args[3], keys: null });
    return entries;
  }
  if (namespace === 'Object') {
    if (method === 'defineProperty') {
      const key = mutationKeyName(args[1], true, operandContext(args[1]));
      return [{ targetNode: args[0], keys: key !== null ? [key] : null }];
    }
    if (method === 'assign' || method === 'defineProperties') {
      const keys = new Set();
      const definite = new Set();
      let open = false;
      for (const source of method === 'assign' ? args.slice(1) : [args[1]]) {
        if (collectObjectLiteralKeys(source, operandContext(source), keys, definite)) open = true;
      }
      const entries = [];
      const possible = keys.difference(definite);
      if (definite.size) entries.push({ targetNode: args[0], keys: [...definite] });
      if (possible.size) entries.push({ targetNode: args[0], keys: [...possible], possible: true });
      if (open) entries.push({ targetNode: args[0], keys: null });
      return entries;
    }
    return [];
  }
  if (namespace === 'Reflect' && REFLECT_MUTATORS.has(method)) {
    const key = mutationKeyName(args[1], true, operandContext(args[1]));
    const host = mutatorTarget(method, args);
    // The target can reject the set or handle it with a setter without installing a property on the receiver.
    return host ? [{ targetNode: host, keys: key !== null ? [key] : null, possible: host !== args[0] }] : [];
  }
  return [];
}

// A stable binding can select among several mutators. Keep each possible namespace and method,
// including methods extracted by destructuring or supplied by a pure import.
function bareCalleeStaticPairs(callee, ctx) {
  if (callee?.type !== 'Identifier') return [];
  const pairs = [];
  for (const member of boundDeclaratorValues(callee.name, ctx)) {
    if (member.type === 'Identifier') {
      // `const dp = _Object$defineProperty;` - a pass over an emitter's own output stores
      // the MINTED import; the mutator resolves through the import's entry, or the
      // defineProperty write goes unseen and the deopt it owed is lost on the re-pass
      const minted = mintedMutatorPair(member.name, ctx);
      if (minted) pairs.push(minted);
      continue;
    }
    if (member.type !== 'MemberExpression' && member.type !== 'OptionalMemberExpression') continue;
    // a resolvable namespace with an UNREADABLE method (`const fn = Object[m]`) still names a
    // possible mutator - the caller deopts the call's mutation hosts whole
    const method = mutationKeyName(member.property, member.computed, ctx);
    const namespace = peeledNamespaceName(member.object, ctx);
    if (namespace || unwrapRuntimeExpr(member.object)?.type === 'ThisExpression') pairs.push({ namespace, method });
  }
  // a require-style pure binding's declarator init is the require CALL itself - neither a
  // member nor an identifier source; the import-entry canon answers for the binding name
  // (shadow-guarded inside `pureImportEntryOf`)
  const minted = !pairs.length && mintedMutatorPair(callee.name, ctx);
  return minted ? [minted] : pairs;
}

// the (namespace, method) pair an ENTRY mints (`reflect/apply` -> `Reflect.apply`), which is what
// a prior pass leaves behind where the source spelled the member. one rule, asked by the scoped
// stage through a binding name and by the census through the import source it walks past
function mutatorPairFromEntry(entry) {
  const segments = entry ? entry.split('/') : [];
  if (segments.length !== 2) return null;
  const namespace = entryToGlobalHint(segments[0]);
  return namespace ? { namespace, method: kebabToCamel(segments[1]) } : null;
}

// (namespace, method) of a name bound by a pure-package DEFAULT import (or require binding)
// at the program root (`_Object$defineProperty` -> `Object.defineProperty`): the entry tail
// past the flavor namespace spells the pair. null for anything else
function mintedMutatorPair(name, ctx) {
  return mutatorPairFromEntry(pureImportEntryOf(ctx.path, name, ctx.adapter.packages));
}

// a mutation whose KEY the canons cannot read could have hit any member of its receiver -
// the receiver's whole NAME deopts through the slot channel every reader already consults
// (`isMutatedStaticPair`); a prototype receiver deopts its own members alone (below). the GLOBAL OBJECT
// itself is carved out: `globalThis[k] = v` is the ubiquitous UMD / export-global / registry
// idiom, and deopting the whole file over it would strip every polyfill from such files -
// the computed-global write stays the documented precision limit, uniform with the
// logical-install carve-out. `record` files a key at the write, `recordUnplaced` with no write a read
// could precede
function addReceiverDeopt(record, name, recordUnplaced) {
  if (POSSIBLE_GLOBAL_OBJECTS.has(name)) return;
  // a PROTOTYPE receiver's own members are what is unknown, not the constructor: usage-pure respells
  // `Map.prototype` with the rest of the file's `Map` reads, so the patch lands on the prototype its own
  // instances carry - and a native construction would miss the constructor's fixes on an old engine.
  // the patch reaches instances made before it as well, so no read of a member runs ahead of it
  if (name.endsWith('.prototype')) {
    recordUnplaced(mutatedStaticKey(name, MUTATED_MEMBERS_UNKNOWN));
    return;
  }
  record(mutatedStaticKey(name, MUTATED_MEMBERS_UNKNOWN));
}

// the values a PARAMETER holds that its own function spells: the DEFAULT, taken whenever a call
// omits the argument (a destructured parameter selects its slot through the canonical pattern
// pairer). Actual arguments of closed calls are recorded in the file alias census.
function paramDefaultValues({ identNode, binding, ctx }) {
  const declPath = binding.declarationPath;
  if (!declPath) return [];
  let paramPath = declPath;
  let fnPath = declPath.parentPath;
  while (fnPath?.node && !FUNCTION_LIKE_NODE_TYPES.has(fnPath.node.type)) {
    paramPath = fnPath;
    fnPath = fnPath.parentPath;
  }
  const param = paramPath.node;
  if (param.type !== 'AssignmentPattern' || !dropLeadingThisParam(fnPath?.node?.params ?? []).includes(param)) return [];
  return param.left.type === 'Identifier' ? [param.right] : patternSlotValues(param.left, param.right, identNode.name, ctx);
}

// --- the per-site collector callback (shared by both plugins' traversals) ---
// classify the node as a mutation site (namespace shadowing is subsumed by the name canon),
// resolve the receiver through the read-side canons and record every `name.key` pair; a
// `keys: null` entry (unreadable key) deopts each resolved receiver name whole. after the
// traversal the caller runs `finalizeMutationSet`: identity self-copies were skipped TRUSTING
// their proxy receiver, and if the file also mutates that receiver's own slot (`self = fake;
// Promise = self.Promise`) the copy installs the replacement's value - re-record the skipped
// slots against the COMPLETE set, iterating because one re-recorded slot can invalidate
// another skip's receiver
function createMutationSiteHandler({ rootNode, adapter, mutated, resolveStaticKey = null, restCopies, census, typeGuard = false }) {
  const pendingIdentitySkips = [];
  let possibleInstalls;
  let globalReceiverWrites;
  // the write behind every recorded key, by key - null where a key stands for no write it can place -
  // and the path it stands at (`slotReadPrecedesItsWrites`)
  const sites = new Map();
  function recordMutation(key, node, path = null, named = true) {
    if (named) mutated.add(key);
    let list = sites.get(key);
    if (!list) sites.set(key, list = []);
    list.push(node);
    if (path) MUTATION_WRITE_PATHS.set(node, path);
  }
  // one resolution per target NODE: the same site is classified twice by construction (the host
  // visitor accepts a bare `=` LHS that the member visitor also reaches), and a mutator whose
  // source keys came back partly readable yields two entries on one target. the node fixes its
  // own scope, so the answer cannot differ between those visits
  const resolved = new WeakMap();
  const pastCeilingFans = new WeakMap();
  function resolveTargetOnce(targetNode, path) {
    if (resolved.has(targetNode)) return resolved.get(targetNode);
    path = mutatorOperandPath(path, targetNode);
    let names = resolveMutationSite({
      programNode: rootNode,
      mutated,
      targetNode,
      scope: path.scope,
      adapter,
      path,
      resolveStaticKey,
      pastCeilingFans,
      restCopies,
      census,
    });
    const possible = census?.possibleStaticTargets?.get(unwrapRuntimeExpr(targetNode));
    if (possible) names = {
      ...names,
      names: [...new Set([...names.names, ...possible])],
      possible: new Set([...names.possible ?? [], ...possible]),
    };
    resolved.set(targetNode, names);
    return names;
  }
  function handleSite(path) {
    const ctx = {
      scope: path.scope,
      adapter,
      path,
      programNode: rootNode,
      pendingIdentitySkips,
      resolveStaticKey,
      resolveTarget: resolveTargetOnce,
      typeGuard,
    };
    let entries = classifyMutationSite(path, ctx);
    if (!entries.length && typeGuard && isCallShape(path.node)) {
      const { callee, args, argsUnknown } = mutationCallArguments(path.node, ctx);
      if (!argsUnknown && callee?.type === 'Identifier') entries = mutatorEntries(null, null, args, ctx);
    }
    if (!entries.length) return;
    // ... the write, whichever visit reached it: the member a host visitor also accepts as its
    // assignment's target writes where that assignment does, after the value it stores is read
    const target = climbTransparentWrapperPath(path);
    const sitePath = target.parent?.type === 'AssignmentExpression' && target.parent.left === target.node ? target.parentPath : path;
    const site = sitePath.node;
    function recordHere(key, named) {
      recordMutation(key, site, sitePath, named);
    }
    function recordUnplaced(key) {
      recordMutation(key, null);
    }
    for (const entry of entries) {
      // An opaque iterator supplies no evidence that its yielded receiver is a particular constructor.
      if (typeGuard && entry.iteratedReceiver) continue;
      if (entry.globalSlotKey) {
        recordHere(mutatedStaticKey('globalThis', entry.globalSlotKey));
        continue;
      }
      const { targetNode, predicatesOnly } = entry;
      const { names, receiverDeopts, possible, unknownOwners } = entry.iteratedReceiver
        ? { names: STATIC_OWNERS, receiverDeopts: [], unknownOwners: new Set(STATIC_OWNERS) }
        : resolveTargetOnce(targetNode, path);
      const nativeWrite = targetNode && adapter.isOptedOut?.(targetNode, true);
      for (const name of names) {
        let keys = predicatesOnly ? Object.keys(knownBuiltInReturnTypes.staticTypeGuards[name] ?? {}) : entry.keys;
        if (!predicatesOnly && unknownOwners?.has(name) && keys) keys = keys.filter(key => memberKeyPinsNamespace(name, key));
        if ((predicatesOnly || unknownOwners?.has(name)) && keys && !keys.length) continue;
        // A disabled write lands on the native constructor. Retain that identity throughout
        // the file, including reads before the write and aliases captured ahead of it.
        if (nativeWrite) {
          const nativeName = name.endsWith('.prototype') ? name.slice(0, -10) : name;
          if (hasConstructorEntry(nativeName)) recordUnplaced(mutatedStaticKey('globalThis', nativeName));
        }
        // Preserve the target's certainty even when a realm replacement defers its publication.
        if (keys && (entry.possible || possible?.has(name) || CENSUS_PAIRINGS.get(site)?.resolvedMutator?.possible)
          && staticInstallTarget(site, rootNode)) {
          possibleInstalls ??= new Map();
          for (const key of keys) {
            const pair = mutatedStaticKey(name, key);
            if (!possibleInstalls.has(pair)) possibleInstalls.set(pair, new Set());
            possibleInstalls.get(pair).add(site);
          }
        }
        if (targetNode && !nativeWrite && census?.mutationRoots?.globalSlots.has(name) && !POSSIBLE_GLOBAL_OBJECTS.has(name)
          && writeTargetsReadSlot(targetNode, { ...ctx, objectName: 'globalThis', keyName: name })) {
          const read = lookupReadPath(path, targetNode);
          globalReceiverWrites ??= new Map();
          pushMultimap(globalReceiverWrites, name, { keys, read, targetNode, recordHere, recordUnplaced });
          continue;
        }
        recordMemberKeys(name, keys, recordHere, recordUnplaced);
      }
      if (!predicatesOnly) for (const name of receiverDeopts) addReceiverDeopt(recordHere, name, recordUnplaced);
    }
  }
  function memberKeyPinsNamespace(name, key) {
    return key === '__proto__' || key === 'prototype' || key.startsWith('Symbol.')
      || hasOwnStaticDefinition(name, key) || Boolean(inheritedStaticOwner(name, key))
      || Object.hasOwn(knownBuiltInReturnTypes.staticMethods[name] ?? {}, key)
      || Object.hasOwn(knownBuiltInReturnTypes.staticProperties[name] ?? {}, key);
  }
  // Pin the namespace beside its named members. An import of just the member can be tree-shaken.
  function recordMemberKeys(name, keys, recordHere, recordUnplaced) {
    if (keys) for (const key of keys) {
      recordHere(mutatedStaticKey(name, key));
      recordHere(mutatedStaticKey(name, MUTATED_STATIC_PINNED));
    }
    // An unknown realm key can change a tracked global without setting its named write flag.
    // Keep that fact local to the write census so unrelated globals still receive their polyfills.
    else if (POSSIBLE_GLOBAL_OBJECTS.has(name)) recordHere(mutatedStaticKey('globalThis', MUTATED_MEMBERS_UNKNOWN), false);
    else addReceiverDeopt(recordHere, name, recordUnplaced);
  }
  function finalizeMutationSet() {
    // Replacing a realm binding does not replace the constructor inherited by its subclasses.
    // An alias captured before the replacement still patches the original constructor.
    if (globalReceiverWrites) for (const [name, members] of globalReceiverWrites) {
      const writes = sites.get(mutatedStaticKey('globalThis', name));
      const { openKeys } = census.mutationRoots;
      const replaced = writes?.length && !pendingIdentitySkips.length && !openKeys?.has(null) && !openKeys?.has(name)
        && writes.every(write => writesFreshGlobal(write, name, adapter));
      // A single dominating replacement is enough. Keep the usual read budget on large write sets.
      let witnesses = replaced && writes;
      if (writesPastCeiling(witnesses)) {
        const top = writes.find(write => MUTATION_WRITE_PATHS.get(write)?.parentPath?.parentPath?.node.type === 'Program');
        witnesses = [top ?? writes[0]];
      }
      for (const { keys, read, targetNode, recordHere, recordUnplaced } of members) {
        if (witnesses && reassignmentDominatesUsage({
          reassignmentNodes: witnesses,
          usagePath: read,
          usageNode: targetNode,
          beforeNode: targetNode,
        })) continue;
        recordMemberKeys(name, keys, recordHere, recordUnplaced);
      }
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const skip of pendingIdentitySkips) {
        if (!isMutatedStaticPair('globalThis', skip.proxyName, mutated)) continue;
        const key = mutatedStaticKey('globalThis', skip.slotKey);
        if (!mutated.has(key)) {
          recordMutation(key, null);
          changed = true;
        }
      }
    }
    if (possibleInstalls) POSSIBLE_STATIC_INSTALLS.set(mutated, possibleInstalls);
  }
  return { handleSite, finalizeMutationSet, sites };
}

// the writes behind a census set's keys, kept beside the set it hands the readers, the path of each, and whether
// each never runs, settled on the tree as the source wrote it (`settleCensusWrites`)
const MUTATION_WRITE_SITES = new WeakMap();
// Only destructuring asks whether a conditional or lowered target can hide a write.
// Counting it as a definite write would suppress ordinary static substitutions too.
const UNCOUNTED_WRITES = new WeakSet();
const POSSIBLE_STATIC_INSTALLS = new WeakMap();
const MUTATION_WRITE_PATHS = new WeakMap();
const MUTATION_WRITE_NEVER_RUNS = new WeakMap();
// ... and the settlements finished: a settlement asks reads of the set while it fills its answers
const SETTLED_ANSWERS = new WeakSet();

// Copy semantic keys and placed-write counts (0 when unplaced) so snapshots never retain pre's AST.
export function snapshotMutatedStatics(mutated) {
  const sites = MUTATION_WRITE_SITES.get(mutated);
  const wild = mutatedStaticKey('globalThis', MUTATED_MEMBERS_UNKNOWN);
  const unknown = sites?.has(wild) || UNCOUNTED_WRITES.has(mutated);
  if (!mutated?.size && !unknown) return null;
  const summary = new Map();
  // A negative count carries uncertainty about the receiver. It must not disable every global in post.
  if (unknown) summary.set(wild, -1);
  for (const key of mutated) {
    const list = sites?.get(key);
    summary.set(key, list?.length && !list.includes(null) ? list.length : 0);
  }
  return summary;
}

// Merge pre-phase mutated static keys into post's fresh set while retaining post's write-site metadata.
// Independent keys added in post keep their site tables; inherited keys keep post's order only when the
// emitted pre source arrives unchanged in post and every pre-seen write remains placed, otherwise `[null]`.
export function mergeMutatedStatics(inherited, current, { sameOutput = false } = {}) {
  if (UNCOUNTED_WRITES.has(inherited)) UNCOUNTED_WRITES.add(current ??= new Set());
  if (!inherited?.size) return current;
  const isSummary = inherited instanceof Map;
  current ??= new Set();
  const preSites = isSummary ? null : MUTATION_WRITE_SITES.get(inherited);
  const curSites = MUTATION_WRITE_SITES.get(current);
  for (const key of isSummary ? inherited.keys() : inherited) {
    if (isSummary && inherited.get(key) === -1 && key === mutatedStaticKey('globalThis', MUTATED_MEMBERS_UNKNOWN)) {
      UNCOUNTED_WRITES.add(current);
      continue;
    }
    current.add(key);
    if (!curSites) continue;
    let preCount = 0;
    if (isSummary) preCount = inherited.get(key) ?? 0;
    else {
      const preList = preSites?.get(key);
      if (preList?.length && recordedWriteSites(preList, null)?.live) preCount = preList.length;
    }
    const curList = curSites.get(key);
    if (!sameOutput || !preCount || !curList || curList.length < preCount
      || !recordedWriteSites(curList, null)?.live) {
      curSites.set(key, [null]);
    }
  }
  return current;
}

// the never-run answer of every write the census recorded against `mutatedSet`, by write - settled once, all
// writes together (`settleWriteNeverRuns`), the installs of a global through the realm taken as ones that never
// run (`isRealmMemberInstall`) - a write a static key records is no such install - or null where no write can be
// decided. both plugins settle it once the set is in place, before a render rewrites anything: a render may rebuild
// the node a write stands in (an argument of a call pure respells, a receiver it memoizes) and leave the recorded
// write outside the tree, where no guard of it can be found. an ask of a set no one settled settles it there
export function settleCensusWrites({ mutatedSet, adapter }) {
  const sites = MUTATION_WRITE_SITES.get(mutatedSet);
  if (!sites || !adapter?.decidedSelection) return null;
  if (MUTATION_WRITE_NEVER_RUNS.has(mutatedSet)) return MUTATION_WRITE_NEVER_RUNS.get(mutatedSet);
  const writes = new Set();
  const staticWrites = new Set();
  const globalSlotKeyPrefix = mutatedStaticKey('globalThis', '');
  for (const [recorded, list] of sites) for (const write of list) {
    if (!write) continue;
    writes.add(write);
    if (!recorded.startsWith(globalSlotKeyPrefix)) staticWrites.add(write);
  }
  const answers = new Map();
  MUTATION_WRITE_NEVER_RUNS.set(mutatedSet, answers);
  settleWriteNeverRuns({
    writes,
    assumable: [...writes].filter(write => !staticWrites.has(write) && isRealmMemberInstall(write)),
    answers,
    pathOf: write => MUTATION_WRITE_PATHS.get(write),
    adapter,
  });
  SETTLED_ANSWERS.add(answers);
  return answers;
}

// ... the census writes the never-run hypothesis takes: an assignment to a member of the realm or of an alias of
// it (`globalThis.Map = shim`, `realm.Map = shim`). a bare-name write (`Map ||= shim`) is a slot write that keeps
// the name deopted - an accepted asymmetry with the `Map || (Map = shim)` a lowering leaves, a selection whose right
// never runs where the build serves the name (`writeNeverRuns`)
function isRealmMemberInstall(write) {
  return write.type === 'AssignmentExpression' && isMemberAccessNode(unwrapRuntimeExpr(write.left));
}

function staticInstallTarget(write, programNode) {
  if (write?.type === 'AssignmentExpression') return VALUE_FLOW_ASSIGN_OPS.has(write.operator) && unwrapRuntimeExpr(write.left).object;
  if (!isCallShape(write)) return null;
  const pairing = CENSUS_PAIRINGS.get(write);
  const call = pairing?.resolvedMutator ?? CALL_BUILTINS.get(programNode)?.get(write);
  return isBuiltinMutator(call) && call.method !== 'deleteProperty' && mutatorTarget(call.method, call.args ?? pairing.args);
}

function allStaticInstalls(record, path) {
  if (!record?.live?.length) return false;
  if (record.installs === undefined) {
    const program = rootProgramOf(path);
    record.installs = record.live.every(write => staticInstallTarget(write, program));
  }
  return record.installs;
}

// A literal loop can establish its first owner's static before proceeding to the next iteration.
function firstIterationInstall(site, target, object, adapter) {
  const { node, parentPath: stmt } = site;
  if (target?.type !== 'Identifier' || node.operator !== '=' || stmt?.node.expression !== node) return null;
  const block = stmt.parentPath;
  const loop = block?.node.type === 'BlockStatement' ? block.parentPath : block;
  const head = loop?.node;
  if (head?.type !== 'ForOfStatement' && head?.type !== 'ForStatement'
    || !isQuietLiteralOperand(node.right) && !FN_NODE_TYPES.has(node.right.type) || memberKeyName(node.left) === null) return null;
  const statements = statementListOf(head.body) ?? [head.body];
  let elements;
  if (head.type === 'ForOfStatement') {
    if (statements[0] !== stmt.node || head.left.declarations?.[0]?.id.name !== target.name) return null;
    // Earlier user code could replace the iterator prototype's next even with the default array iterator.
    const program = loop.parentPath?.node;
    if (program?.type !== 'Program') return null;
    const top = program.body;
    const at = childSpanOwnerIndex(top, head);
    if (top[at] !== head) return null;
    // A static dependency can replace the iterator before a loop above its import or re-export.
    const census = ESCAPE_CENSUS.get(program);
    if (!census) return null;
    census.importsUserCode ??= top.some(decl => decl.source && !isTypeOnlyImportKind(decl.importKind ?? decl.exportKind)
      && !pureImportSubpath(decl.source.value, adapter.packages));
    if (census.importsUserCode) return null;
    for (let i = at - 1; i >= 0; i--) {
      const prior = top[i];
      if (inertStatement(prior)) continue;
      if (prior.source) continue;
      if (prior.type !== 'VariableDeclaration' || prior.declarations.some(decl => decl.init)) return null;
    }
    elements = forOfIterableElements(head, adapter.isMutatedStaticSlot);
  } else {
    const declarations = head.init?.declarations;
    if (declarations?.length !== 2 || statements[1] !== stmt.node) return null;
    const [counter, list] = declarations;
    const prefix = statements[0].declarations;
    const select = prefix?.[0]?.init;
    const { test } = head;
    if (counter.id.type !== 'Identifier' || list.id.type !== 'Identifier' || counter.id.name === list.id.name
      || counter.init?.value !== 0 || list.init?.type !== 'ArrayExpression' || prefix?.length !== 1
      || prefix[0].id.name !== target.name || !isMemberAccessNode(select) || !select.computed
      || select.object.name !== list.id.name || select.property.name !== counter.id.name
      || test?.operator !== '<' || test.left.name !== counter.id.name || !isMemberAccessNode(test.right)
      || test.right.object.name !== list.id.name || memberKeyName(test.right) !== 'length') return null;
    elements = list.init.elements;
  }
  // Evaluating later elements must not change the counter or the global selected by the first.
  if (unwrapRuntimeExpr(elements?.[0])?.name !== object || adapter.hasBinding({ name: object, scope: loop.scope, path: loop })) return null;
  return elements.every(item => {
    const value = unwrapRuntimeExpr(item);
    return value?.type === 'Identifier' && (adapter.hasBinding({ name: value.name, scope: loop.scope, path: loop })
      || NATIVE_STATIC_OWNERS.has(value.name) && !isMutatedGlobalSlot(adapter, value.name));
  }) ? loop.get(head.type === 'ForOfStatement' ? 'right' : 'init') : null;
}

// What an installer's if test answers when this slot is absent, or null for an independent condition.
function staticTestWhenAbsent(branch, site, object, key, adapter, target) {
  let test = unwrapRuntimeExpr(branch.node.test);
  let whenAbsent = false;
  if (test.operator === '!') {
    test = unwrapRuntimeExpr(test.argument);
    whenAbsent = true;
  } else if (EQUALITY_OPERATORS.has(test.operator)) {
    const left = unwrapRuntimeExpr(test.left);
    const right = unwrapRuntimeExpr(test.right);
    const [probe, literal] = left.operator === 'typeof' ? [left, right] : [right, left];
    if (probe.operator === 'typeof' && typeof literal.value === 'string') {
      const equal = literal.value === 'undefined';
      whenAbsent = test.operator.startsWith('=') ? equal : !equal;
      test = probe.argument;
    }
  }
  if (writeTargetsReadSlot(test, { objectName: object, keyName: key, scope: branch.scope, adapter, path: branch })) return whenAbsent;
  const receiver = unwrapRuntimeExpr(test.object);
  if (target?.type === 'Identifier' && target.name === receiver?.name && staticMemberKeyName(test) === key) {
    const at = lookupReadPath(site, target);
    const param = adapter.getBinding({ name: target.name, scope: at.scope, path: at, read: target });
    if (param?.kind === 'param' && !param.constantViolations?.length) {
      const binding = adapter.getBinding({ name: target.name, scope: branch.scope, path: branch, read: receiver });
      if (param.node === binding?.node) return whenAbsent;
    }
  }
  return null;
}

// A shim guarded solely by the slot's absence installs its own method on that path.
function staticInstallAnchor(site, frame, object, key, adapter, target) {
  const position = site.node.type === 'AssignmentExpression' ? target : site.node;
  const guards = collectVarGuardsToDeclarator(frame.node, position);
  if (!guards?.length) return site.node;
  const branch = guards.length === 1 && pathOfNode(site, guards[0])?.parentPath;
  // Legacy decoration can run after static initialization. Only completion of the class proves the install.
  if (branch?.node?.type === 'Decorator') {
    for (let at = branch.parentPath; at; at = at.parentPath) if (CLASS_NODE_TYPES.has(at.node.type)) return at.node;
  }
  if (branch?.node?.type !== 'IfStatement') return null;
  const consequent = guards[0] === branch.node.consequent;
  return staticTestWhenAbsent(branch, site, object, key, adapter, target) === consequent ? branch.node : null;
}

// A read after a normally completed try saw its required call. The try itself never dominates
// its own finally, and a catch or diverting finalizer may let an interrupted installation return.
function completedInstallTry(site) {
  const stmt = site.parentPath;
  const block = stmt?.parentPath?.node;
  const attempt = stmt?.parentPath?.parentPath?.node;
  if (stmt?.node.type !== 'ExpressionStatement' || attempt?.type !== 'TryStatement' || attempt.block !== block
    || attempt.handler || subtreeLeavesThroughExit(attempt.finalizer)) return null;
  return nodeAlwaysReaches(block, node => node === stmt.node) ? attempt : null;
}

// Follow closed calls into the read's frame. A skipped write or call can leave the slot absent.
function conditionalInstallSites(writes, frame, object, key, adapter, uncertainKey) {
  const local = [];
  const required = [];
  const program = rootProgramOf(frame);
  for (const write of writes) {
    // The site census has already resolved this pair, including the actual owners of a parameter.
    const target = unwrapRuntimeExpr(staticInstallTarget(write, program));
    const path = target && MUTATION_WRITE_PATHS.get(write);
    if (!path) return null;
    const start = uncertainKey ? path : firstIterationInstall(path, target, object, adapter) ?? path;
    const pending = [[start, uncertainKey || write.operator === '&&=']];
    const projected = new Map();
    for (const [site, maySkip] of pending) {
      const owner = findNearestVarScopeOwner(site);
      const original = site === path && target;
      const anchor = !maySkip && staticInstallAnchor(site, owner, object, key, adapter, original);
      // A parameter decorator executes where the class is defined, even if its AST lives in the constructor.
      if (anchor && anchor !== site.node && CLASS_NODE_TYPES.has(anchor.type)) {
        pending.push([pathOfNode(site, anchor), false]);
        continue;
      }
      if (owner.node === frame.node || owner.node === program || nodeRangeContains(owner.node, frame.node)) {
        if (owner.node === frame.node) local.push(site);
        if (!maySkip) {
          required.push(anchor || site.node);
          const completed = completedInstallTry(site);
          if (completed) required.push(completed);
        }
        continue;
      }
      if (!FUNCTION_LIKE_NODE_TYPES.has(owner.node.type) || owner.node.async || owner.node.generator
        || writesPastCeiling(pending)) continue;
      // An unconditional path to this body already covers every conditional one.
      const skipped = !anchor || !precedingSiblingsExitFree(site, owner.node, (statement, block) => {
        if (statement.type !== 'IfStatement') return false;
        const branch = pathOfNode(block, statement);
        const whenAbsent = branch && staticTestWhenAbsent(branch, site, object, key, adapter, original);
        const taken = whenAbsent ? statement.consequent : statement.alternate;
        return whenAbsent !== null && (!taken || !subtreeLeavesThroughExit(taken));
      });
      const previous = projected.get(owner.node);
      if (previous === false || previous === skipped) continue;
      projected.set(owner.node, skipped);
      const refs = closedCallableReferences(owner, adapter);
      // A function installed in a local method slot has no named binding. Its parameter census pairs the actual call.
      const sites = refs ?? ESCAPE_CENSUS.get(program)?.parameterCalls(owner.node);
      if (!sites || writesPastCeiling(sites)) continue;
      for (const ref of sites) {
        const call = refs ? immediateInvocationOf(ref) : pathOfNode(site, ref.call);
        if (call) pending.push([call, skipped]);
      }
    }
  }
  return { local, required };
}

// Follow the writer's only reference through an optional factory to the alias's only call.
function storedWriterCall(ref, adapter) {
  let source = peelTransparentExprAncestorPath(ref);
  if (source.parentPath?.node.type === 'ReturnStatement') {
    const factory = findNearestVarScopeOwner(source);
    if (factory.node.async || factory.node.generator || singleReturnBodyExpression(factory.node.body) !== source.node) return null;
    const refs = closedCallableReferences(factory, adapter);
    source = refs?.length === 1 && immediateInvocationOf(peelTransparentExprAncestorPath(refs[0]));
    if (!source) return null;
    source = peelTransparentExprAncestorPath(source);
  }
  const store = source.parentPath?.node;
  const target = store?.type === 'VariableDeclarator' && store.init === source.node ? store.id
    : store?.operator === '=' && store.right === source.node && valueIsDroppedAt(source.parentPath) ? store.left : null;
  if (target?.type !== 'Identifier') return null;
  const { name } = target;
  const binding = adapter.getBinding({ name, scope: source.scope, path: source });
  const declaration = bindingDeclarationPath(binding);
  if (declaration?.node.type !== 'VariableDeclarator' || declaration.node.id.name !== name) return null;
  const uses = adapter.collectBindingReferences(declaration, name, { closed: true });
  const reads = uses?.filter(use => use.parentPath?.node.operator !== '=' || use.parentPath.node.left !== use.node);
  const call = reads?.length === 1 && immediateInvocationOf(reads[0]);
  return call && call.node.callee === reads[0].node ? { source: source.node, binding, declaration, call } : null;
}

// A required call establishes this straight-line store. A replaceable alias instead
// identifies the function it invoked, as long as it remains unchanged until the read.
function selectedStaticWriter(write, object, key, path, adapter) {
  const site = MUTATION_WRITE_PATHS.get(write);
  const writer = site && findNearestVarScopeOwner(site);
  const fn = writer?.node;
  if (fn?.type !== 'FunctionDeclaration' || !fn.id || fn.async || fn.generator || write.operator !== '='
    || fn.body.body.length !== 1 || fn.body.body[0].expression !== write || memberKeyName(write.left) !== key) return null;
  const [param] = fn.params;
  if (fn.params.length !== 1 || param.type !== 'Identifier' || unwrapRuntimeExpr(write.left.object)?.name !== param.name) return null;
  const program = rootProgramOf(path);
  if (ESCAPE_CENSUS.get(program)?.hasEval()) return null;

  // A required call through a known element or data property has already run the assignment.
  const calls = PARAMETER_STATIC_SOURCES.get(program)?.get(nodePositionKey(param) ?? param)?.writerCalls?.get(object);
  if (calls && !writesPastCeiling(calls) && staticInstallDominates(calls, path, adapter)) return true;
  const refs = closedCallableReferences(writer, adapter);
  const alias = refs?.length === 1 && storedWriterCall(refs[0], adapter);
  if (!alias) return null;
  const { source, binding, declaration, call } = alias;
  const { name } = declaration.node.id;
  function isChoice(value) { return value === source || inertFunction(unwrapRuntimeExpr(value)); }
  if (!isChoice(declaration.node.init)
    || bindingDeclarationPath(adapter.getBinding({ name, scope: path.scope, path }))?.node !== declaration.node
    || bindingDeclarationPath(adapter.getBinding({ name: fn.id.name, scope: path.scope, path }))?.node !== fn) return null;
  // When extraction splits a pattern, its remaining bindings retain the original read position.
  const read = path.node.id ?? path.node.left ?? path.node;
  if (call.parentPath?.node.expression !== call.node
    || call.parentPath.parentPath?.node !== program || readRunsDeferredWithin(path, program) || !provablyPrecedes(call.node, read)
    || !provablyPrecedes(declaration.node, call.node)
    || call.node.arguments.length !== 1 || unwrapRuntimeExpr(call.node.arguments[0])?.name !== object
    || adapter.hasBinding({ name: object, scope: call.scope, path: call })) return null;
  const changes = binding.constantViolations ?? [];
  if (!changes.length) return declaration.node.init === source || null;
  if (writesPastCeiling(changes) || !changes.every(violation => {
    const change = violation.node ?? violation;
    if (change.operator !== '=' || change.left?.name !== name || !isChoice(change.right)
      || !provablyPrecedes(change, call.node)) return false;
    const at = pathOfNode(path, change);
    return at && !readRunsDeferredWithin(at, program);
  })) return null;
  return { callee: name, writer: fn.id.name };
}

function observedStaticStores(record, object, key, path, adapter, getInjector) {
  const program = rootProgramOf(path);
  if (!getInjector || writesPastCeiling(record.live) || ESCAPE_CENSUS.get(program)?.hasEval()) return null;
  const sites = [];
  const writes = new Set(record.live);
  for (const write of writes) {
    const site = MUTATION_WRITE_PATHS.get(write);
    const wrapped = climbTransparentWrapperPath(site);
    const parent = wrapped?.parentPath;
    // Both the operand and its update or delete can appear in the census for the same store.
    if (object === 'globalThis' && wrapped && parent?.node.argument === wrapped.node && writes.has(parent.node)) continue;
    const expression = parent?.node.type === 'LogicalExpression' && parent.node.right === wrapped.node
      ? climbTransparentWrapperPath(parent) : wrapped;
    const statement = expression?.parentPath?.node;
    const operand = write.type === 'AssignmentExpression' && write.operator === '=' ? write.left
      : write.type === 'UpdateExpression' || write.operator === 'delete' ? write.argument : null;
    const directGlobal = object === 'globalThis' && operand && site
      && writeTargetsReadSlot(operand, { objectName: object, keyName: key, scope: site.scope, adapter, path: site });
    if (directGlobal && (statement?.type !== 'ExpressionStatement' || statement.expression !== expression.node
      || write.operator !== '=')) {
      sites.push({ expression: write });
      continue;
    }
    if (statement?.type !== 'ExpressionStatement' || statement.expression !== expression.node) return null;
    const target = unwrapRuntimeExpr(staticInstallTarget(write, program));
    if (!target && !directGlobal) return null;
    let mutator;
    let computedKey;
    if (write.type === 'CallExpression' && !write.optional) {
      const pair = CENSUS_PAIRINGS.get(write)?.resolvedMutator ?? CALL_BUILTINS.get(program)?.get(write);
      if (!pair || pair.possible || write.arguments[0] !== target) return null;
      const property = unwrapRuntimeExpr(write.arguments[1]);
      if (pair.method === 'set' || pair.method === 'defineProperty') {
        if (write.arguments.length !== 3 || write.arguments[2].type === 'SpreadElement') return null;
        if (property?.value !== key) computedKey = property;
      } else if (pair.namespace !== 'Object' || pair.method !== 'assign' && pair.method !== 'defineProperties'
        || write.arguments.length !== 2 || property?.type !== 'ObjectExpression' || property.properties.length !== 1
        || foldedPropertyKeyName(property.properties[0]) !== key) return null;
      mutator = pair.namespace;
    } else if (!directGlobal) {
      const member = unwrapRuntimeExpr(write.left);
      if (!VALUE_FLOW_ASSIGN_OPS.has(write.operator)) return null;
      if (member.computed) {
        if (member.property.value !== key) computedKey = unwrapRuntimeExpr(member.property);
      } else if (memberKeyName(member) !== key) return null;
    }
    if (computedKey) {
      if (computedKey.type !== 'Identifier') return null;
      const decl = bindingDeclarator(computedKey.name, { path: site, scope: site.scope, adapter });
      if (decl?.id.type !== 'Identifier' || !decl.init
        || flattenBranchingValueNodes([decl.init]).some(value => !(typeof value?.value === 'string'))) return null;
    }

    let receiver;
    const knownOwner = object === 'globalThis'
      ? directGlobal || POSSIBLE_GLOBAL_OBJECTS.has(resolveObjectName({ objectNode: target, scope: site.scope, path: site, adapter }))
      : writeTargetsReadSlot(target, {
        objectName: 'globalThis',
        keyName: object,
        scope: site.scope,
        path: site,
        adapter,
      });
    if (!knownOwner) {
      if (object !== 'globalThis' && adapter.hasBinding({ name: object, scope: site.scope, path: site })) return null;
      const binding = target.type === 'Identifier'
        && adapter.getBinding({ name: target.name, scope: site.scope, path: site, read: target });
      receiver = binding && !binding.constantViolations?.length && (binding.kind !== 'param'
        || !referencesArgumentsObject(findNearestVarScopeOwner(site).node)) ? target.name : true;
    }
    let frame = site;
    while (frame.parentPath && !isVarScopeBoundary(frame.node.type) && frame.node.type !== 'DoExpression') frame = frame.parentPath;
    const completion = frame.node.type === 'DoExpression' || frame.node === program && program.sourceType === 'script';
    sites.push({ statement, receiver, mutator, completion, keyBinding: computedKey?.name });
  }
  return { flag: injectImport => getInjector().staticWriteFlag(object, key, sites, injectImport) };
}

function liveStaticWrites(owners, key, mutated, adapter) {
  const live = [];
  for (const owner of owners) {
    for (const slot of [key, MUTATED_MEMBERS_UNKNOWN]) {
      const pair = mutatedStaticKey(owner, slot);
      if (!mutated.has(pair)) continue;
      const settled = settleCensusWrites({ mutatedSet: mutated, adapter });
      const record = recordedWriteSites(MUTATION_WRITE_SITES.get(mutated)?.get(pair), settled);
      if (!record?.live) return null;
      live.push(...record.live);
    }
  }
  return live;
}

// These literal values are distinct from the original constructor every time the store runs.
function writesFreshGlobal(write, name, adapter) {
  if (write?.operator !== '=') return false;
  const value = installedWriteValue(write.right);
  const path = MUTATION_WRITE_PATHS.get(write);
  return path && (value?.type === 'ObjectExpression' || value?.type === 'ArrayExpression'
    || FUNCTION_LIKE_NODE_TYPES.has(value?.type) || value?.type === 'ClassExpression' && !value.decorators?.length)
    && writeTargetsReadSlot(write.left, { objectName: 'globalThis', keyName: name, scope: path.scope, adapter, path });
}

// A write to a method can win before the constructor itself is replaced.
function repeatedStaticWriter({ object, key, path, mutated, adapter, getInjector, resolvePure, capturedAlias }) {
  const realm = POSSIBLE_GLOBAL_OBJECTS.has(object);
  const inherited = inheritedStaticOwner(object, key);
  if (!realm && !hasOwnStaticDefinition(object, key) && !inherited) return null;
  if (!getInjector || !capturedAlias?.realm && !isMutatedStaticPair('globalThis', realm ? key : object, mutated)) return null;
  // A restored native constructor can still need its missing static. A bare read observes every successful store.
  let writer;
  if (capturedAlias && !realm) {
    const capturedWriter = !capturedAlias.realm && adapter.repeatedGlobalWriter(object, capturedAlias.path);
    if (!capturedAlias.realm && !capturedWriter) return null;
    const stores = liveStaticWrites(['globalThis'], object, mutated, adapter);
    if (!stores || !stores.length && !capturedAlias.realm) return null;
    if (!writesPastCeiling(stores) && stores.every(write => writesFreshGlobal(write, object, adapter))
      && staticInstallDominates(stores, capturedAlias.path, adapter)) return null;
    writer = originalSlotWriter('globalThis', object, path, stores, getInjector);
    if (!capturedAlias.conditional && !capturedAlias.realm) {
      writer.flag = capturedWriter.flag;
    }
  } else writer = adapter.repeatedGlobalWriter(realm ? key : object, path, path.node, !realm);
  if (!writer || realm) return writer;
  const receiverWriter = writer.initial ? { receiverInitial: writer.initial, flag: writer.flag } : writer;
  const live = liveStaticWrites(inherited ? [object, inherited] : [object], key, mutated, adapter);
  if (!live) return null;
  if (!live.length) {
    // The bare global read already imports its constructor on targets missing both it and its static.
    const receiver = unwrapRuntimeExpr(path.node.object);
    if (receiver?.type === 'Identifier' && receiver.name === object && !adapter.hasBinding({ name: object, scope: path.scope, path })) {
      const pure = resolvePure?.({ kind: 'global', name: object }, path);
      if (pure && namespaceEntryCarriesStatic(`${ getInjector().mode }/${ pure.entry }`, object, key)) receiverWriter.constructorPure = pure;
    }
    return receiverWriter;
  }
  // The source wrote its method on the constructor served at that point. Read it from that constructor.
  if (resolvePure?.({ kind: 'global', name: object }, path)) return null;
  const method = observedStaticStores({ live }, object, key, path, adapter, getInjector)
    ?? originalSlotWriter(object, key, path, live, getInjector);
  return { receiverWriter, method };
}

// An ESM dependency may invoke one of these writers before the module captures the original slot.
function originalSlotWriter(owner, key, path, live, getInjector, dynamic = null) {
  return { initial: (injectImport, needsRef) => getInjector().nativeStaticCapture({
    owner,
    program: rootProgramOf(path),
    earlyWriters() {
      const writers = new Set();
      // The first capture owns this slot for the module. Include named replacements
      // even when a computed store requested the capture first.
      const named = dynamic && liveStaticWrites([owner], key, dynamic.set, dynamic.adapter);
      const sites = dynamic ? [...live, ...named ?? [], ...dynamic.writers ?? []] : live;
      for (const write of sites) {
        if (FUNCTION_LIKE_NODE_TYPES.has(write.type)) {
          writers.add(write);
          continue;
        }
        const site = MUTATION_WRITE_PATHS.get(write) ?? (dynamic?.writers?.has(write) && pathOfNode(path, write));
        for (let at = site; at?.parentPath; at = at.parentPath) {
          const host = at.parentPath.node;
          if (host.type === 'AssignmentPattern' && host.right === at.node
            || FUNCTION_LIKE_NODE_TYPES.has(host.type) && host.body === at.node) {
            writers.add(host);
            break;
          }
        }
      }
      return writers;
    },
  }, key, injectImport, needsRef) };
}

// A selection's native slot can itself decide whether the selected installer runs.
function selectedInstallProbe(record, path, adapter) {
  if (usedAsStaticCall(path)) return false;
  const guarded = writesPastCeiling(record.live) || record.live.some(write => !provablyPrecedes(write, path.node)
    && readDecidesWrite({ readNode: path.node, write, usagePath: MUTATION_WRITE_PATHS.get(write), adapter }));
  return guarded && !staticReadOnlyCalled(path, adapter);
}

// A loop can repeat the read, but every later tracked change is also an installation.
// A store which dominates the loop's entry therefore covers every iteration.
function staticInstallDominates(required, path, adapter) {
  if (!required.length) return false;
  for (let at = path; at && !isVarScopeBoundary(at.node.type); at = at.parentPath) {
    if ((at === path || isLoopStatement(at.node)) && reassignmentDominatesUsage({
      reassignmentNodes: required,
      usagePath: at,
      adapter,
      climb: true,
    })) return true;
  }
  return false;
}

// An optional call can test whether the slot exists before installing a shim.
// An ordinary call of a parenthesized optional member still requires that member.
function installCallNeedsSlot(call, slot, directMember) {
  const callee = peelToBareExpr(invocationCalleeOf(call));
  if (callee === slot) return !call.optional;
  const paired = CENSUS_PAIRINGS.get(call)?.callee === slot;
  if (!isMemberAccessNode(callee) || peelToBareExpr(callee.object) !== slot) return paired;
  return (directMember || paired) && (!callee.optional
    || !call.optional && (call.type === 'TaggedTemplateExpression' || calleeParenWrapped(call)));
}

// A read can use the live slot once a required store dominates it or every call that reaches it.
function directInstallMayBeMissing(record, possible, object, key, path, adapter, uncertainKey = false) {
  const frame = findNearestVarScopeOwner(path);
  const byFrame = record.conditionalInstalls ??= new WeakMap();
  if (!byFrame.has(frame.node)) {
    const writes = record.live.filter(write => !possible?.has(write));
    byFrame.set(frame.node, conditionalInstallSites(writes, frame, object, key, adapter, uncertainKey));
  }
  const installs = byFrame.get(frame.node);
  if (!installs || staticInstallDominates(installs.required, path, adapter)) return false;
  if (!installs.local.length) {
    if (!installs.required.length) return true;
    if (installs.beforeCalls === undefined) {
      const refs = closedCallableReferences(frame, adapter);
      installs.beforeCalls = !!refs?.length && !writesPastCeiling(refs) && refs.every(ref => {
        const call = immediateInvocationOf(ref);
        return call && staticInstallDominates(installs.required, call, adapter);
      });
    }
    return !installs.beforeCalls;
  }
  // A presence probe can exit an installer before its later store. A call through the slot needs its value.
  for (let child = path; child.node !== frame.node; child = child.parentPath) {
    const host = child.parentPath.node;
    if (invocationCalleeOf(host)) {
      if (installCallNeedsSlot(host, path.node, true)) return true;
      break;
    }
    if (host.type !== 'IfStatement' || host.test !== child.node || !subtreeLeavesThroughExit(host)) continue;
    function otherExit(statement) {
      return !nodeRangeContains(statement, host);
    }
    if (installs.local.some(site => !precedingSiblingsExitFree(site, frame.node, otherExit))) return false;
  }
  if (installs.local.every(site => provablyPrecedes(site.node, path.node)
    || !readDecidesWrite({ readNode: path.node, write: site.node, usagePath: site, adapter }))) return true;
  return staticReadOnlyCalled(path, adapter);
}

// Above the per-read limit, retain presence probes and only serve definite calls from installation-only sites.
function possibleStaticInstall(record, possible, object, key, path, adapter, uncertainKey) {
  return writesPastCeiling(record.live)
    ? (usedAsStaticCall(path) || staticReadOnlyCalled(path, adapter)) && allStaticInstalls(record, path)
    : directInstallMayBeMissing(record, possible, object, key, path, adapter, uncertainKey);
}

// An exported or otherwise observable capture can still guard a later installation.
function staticReadOnlyCalled(path, adapter) {
  const refs = closedCallableReferences(path, adapter);
  return !!refs?.length && !writesPastCeiling(refs) && refs.every(usedAsStaticCall);
}

function usedAsStaticCall(ref) {
  const direct = immediateInvocationOf(ref);
  if (direct) return installCallNeedsSlot(direct.node, ref.node, false);
  const host = peelTransparentExprAncestorPath(ref).parentPath;
  const call = isMemberAccessNode(host?.node) ? immediateInvocationOf(host) : host;
  return !!call?.node && installCallNeedsSlot(call.node, ref.node, false);
}

// A rendered call can clone its callback. Its stores still belong to the census's source
// frame. Match the read in that same frame before asking which of those stores preceded it.
const sourceFrameReads = new WeakMap();
function readInWriterFrame(read, writerPath) {
  const source = writerPath && findNearestVarScopeOwner(writerPath);
  const current = findNearestVarScopeOwner(read.path);
  if (!source || !current || source.node === current.node || source.node.type !== current.node.type) return read;
  const frame = nodePositionKey(current.node);
  const position = nodePositionKey(read.node);
  if (!position || !frame || nodePositionKey(source.node) !== frame) return read;
  let nodes = sourceFrameReads.get(source.node);
  if (!nodes) {
    sourceFrameReads.set(source.node, nodes = new Map());
    walkAstNodes({
      root: source.node,
      visit(node, parent, field) {
        if (field === 'body' && parent !== source.node && FUNCTION_LIKE_NODE_TYPES.has(parent.type)) return false;
        const span = nodePositionKey(node);
        if (span !== null) {
          const key = `${ node.type }:${ span }`;
          nodes.set(key, nodes.has(key) ? null : node);
        }
      },
    });
  }
  const node = nodes.get(`${ read.node.type }:${ position }`);
  const path = node && pathOfNode(source, node);
  return path ? { node, path } : read;
}

// does a read of the `object.key` pair see the slot this build serves, because no write the census recorded
// against it - under the keys `isMutatedStaticPair` asks - has landed by then? a write in an arm the
// `adapter` build never takes is none, wherever the read is or whether there is one (`writeNeverRuns`, asked
// in the write's own frame): the guard that read selected what this build serves (`if (typeof Promise ==
// 'undefined') self.Promise = shim`), so the patch never lands and every read of the slot sees the build's
// own. a `read` (`{ node, path }`, the path anywhere at or below the owner of the node) that runs before
// every write that may land sees it too (`readRunsBeforeWrites`): `Symbol || (Symbol = shim)` tests the
// global before it patches it, and a read after the patch stays the user's - and so does one ahead of a write
// that decides whether the write runs (`readDecidesWrite`: a read in the test of a guard the build leaves open,
// `if (!window.Promise || Promise.length !== 1) window.Promise = shim`), the test answering at runtime by what
// it holds. every write's decision is the one the census settled for all of them together (`settleCensusWrites`).
// A read before every store on first entry can reach one on re-entry. Give the
// caller the live writers so it can select the user's value after a completed store.
// Direct static reads keep their receiver. A conditional installation may leave its method absent
// (`staticInstallMayBeMissing`); a derived constructor inherits an installation once the defining constructor is written.
function slotReadPrecedesItsWrites({ object, key, read = null, mutatedSet, adapter = null, onRepeat, firstRead = false }) {
  const sites = MUTATION_WRITE_SITES.get(mutatedSet);
  if (!sites) return false;
  const realmPair = POSSIBLE_GLOBAL_OBJECTS.has(object);
  const owner = inheritedStaticOwner(object, key);
  const settled = settleCensusWrites({ mutatedSet, adapter });
  const splits = [];
  for (const [recorded, ordered, inherited] of [
    [mutatedStaticKey(object, key), realmPair],
    [mutatedStaticKey(object, MUTATED_MEMBERS_UNKNOWN), realmPair],
    [owner && mutatedStaticKey(owner, key), true, true],
    [owner && mutatedStaticKey(owner, MUTATED_MEMBERS_UNKNOWN), true, true],
    [isCanonicalGlobalObject(object) ? null : mutatedStaticKey('globalThis', object), true],
  ]) {
    if (!recorded || !mutatedSet.has(recorded)) continue;
    const record = recordedWriteSites(sites.get(recorded), settled);
    if (!record?.live) return false;
    if (!record.live.length) continue;
    // A selected owner may receive this store. A read before every possible store still sees the served static.
    const selected = !ordered && read?.path && POSSIBLE_STATIC_INSTALLS.get(mutatedSet)?.has(recorded);
    if (!ordered && !selected) {
      // The mutator is read before its own call can replace it. A previous invocation may already have done so.
      const call = recorded === mutatedStaticKey(object, MUTATED_MEMBERS_UNKNOWN) && read?.node
        && read.path?.node === read.node && immediateInvocationOf(read.path);
      if (!call || record.live.some(write => write !== call.node) || !noReassignmentReachesUsage({
        reassignmentNodes: record.live,
        usagePath: read.path,
        usageNode: read.node,
        bindingScopeNode: rootProgramOf(read.path),
        deferredWriteFollows: write => write === call.node,
      })) return false;
      continue;
    }
    if (inherited || selected) {
      const order = inheritedWriteOrder(record);
      if (!read?.path || !order) return false;
      function before(path, node) {
        const use = { usageNode: node, usagePath: path, bindingScopeNode: rootProgramOf(path) };
        return noReassignmentReachesUsage({
          reassignmentNodes: order,
          ...use,
          deferredWriteFollows: selected ? write => {
            const writers = record.writerReferences ??= new WeakMap();
            if (!writers.has(write)) writers.set(write, firstWriterReferences(write, adapter));
            const refs = writers.get(write);
            return refs && noReassignmentReachesUsage({ ...use, reassignmentNodes: refs });
          } : null,
        });
      }
      if (!before(read.path, read.node)) {
        const fn = findNearestVarScopeOwner(read.path);
        if (fn?.node.type !== 'FunctionDeclaration' || fn.node.async || fn.node.generator
          || referencesArgumentsObject(fn.node)) return false;
        const refs = closedCallableReferences(fn, adapter);
        if (!refs?.length || writesPastCeiling(refs) || !refs.every(ref => {
          const call = immediateInvocationOf(ref);
          return call && before(call, call.node);
        })) return false;
      }
      if (selected && selectedInstallProbe(record, read.path, adapter)) return false;
    } else splits.push(record.live);
  }
  if (!splits.length) return true;
  if (!read?.node || !read.path) return false;
  const live = [...new Set(splits.flat())];
  if (onRepeat) read = readInWriterFrame(read, MUTATION_WRITE_PATHS.get(live[0]));
  function decides(write, includeSettledGuards = false) {
    return readDecidesWrite({ readNode: read.node, write, usagePath: MUTATION_WRITE_PATHS.get(write), adapter, includeSettledGuards });
  }
  // A program-level capture can precede the first reference to every local writer.
  const programRead = !writesPastCeiling(live) && findNearestVarScopeOwner(read.path)?.node.type === 'Program';
  const order = programRead ? live.flatMap(write => firstWriterReferences(write, adapter) ?? write) : live;
  if (live.some(write => decides(write))) return false;
  const ordered = readRunsBeforeWrites({ readNode: read.node, anchorPath: read.path, writes: order });
  if (!ordered && !onRepeat) return false;
  const at = read.path.node === read.node ? read.path : pathOfNode(read.path, read.node);
  if (!at) return false;
  const program = rootProgramOf(at);
  if (!ordered) {
    // Independent callable frames can run in either order. Observe the actual store in that case.
    if ((readRunsDeferredWithin(at, program) || programRead && live.every(write => provablyPrecedes(read.node, write)))
      && !staticInstallDominates(live, at, adapter)) {
      const deferredStore = live.some(write => readRunsDeferredWithin(MUTATION_WRITE_PATHS.get(write), program));
      // A file can call its own reader on either side of a top-level realm replacement.
      const calls = !deferredStore && realmPair && POSSIBLE_GLOBAL_OBJECTS.has(key)
        && closedCallableReferences(findNearestVarScopeOwner(at), adapter);
      if (deferredStore || calls?.length && !writesPastCeiling(calls) && calls.some(ref => {
        const call = immediateInvocationOf(ref);
        return call && !staticInstallDominates(live, call, adapter);
      })) onRepeat(live, true);
    }
    return false;
  }
  if (readRunsDeferredWithin(at, program) || usageCrossesLoopBackEdgeReassign(at, order)) {
    // Test the census hypothesis on the initial value if every remaining store depends on
    // this guard. An unconditional or independently guarded store can reach a later read.
    if (settled && !SETTLED_ANSWERS.has(settled) && live.every(write => decides(write, true))) return true;
    onRepeat?.(live);
    return firstRead;
  }
  return true;
}

// A local function stored in an array cannot run through it until that array is first used.
function firstWriterReferences(write, adapter) {
  const path = MUTATION_WRITE_PATHS.get(write);
  const fn = path && findNearestVarScopeOwner(path);
  if (!FUNCTION_LIKE_NODE_TYPES.has(fn?.node.type)) return null;
  const refs = closedCallableReferences(fn, adapter);
  if (!refs?.length || writesPastCeiling(refs)) return null;
  if (refs.length === 1 && !ESCAPE_CENSUS.get(rootProgramOf(path))?.hasEval()) {
    const call = storedWriterCall(refs[0], adapter)?.call;
    if (call) return [call.node];
  }
  const uses = [];
  for (const ref of refs) {
    const array = ref.parentPath;
    const via = array?.node.type === 'ArrayExpression' && closedCallableReferences(array, adapter);
    if (via?.length && !writesPastCeiling(via)) uses.push(...via.map(use => use.node));
    else uses.push(ref.node);
    if (writesPastCeiling(uses)) return null;
  }
  return uses;
}

// Cache the live sites per list and finished settlement. The same list can answer both
// a direct lookup and an inherited lookup, which apply different ordering rules.
const RECORDED_WRITE_SITES = new WeakMap();
const UNSETTLED = {};
function recordedWriteSites(list, settled) {
  if (!list) return null;
  const settlement = settled ?? UNSETTLED;
  const keeps = settled === null || SETTLED_ANSWERS.has(settled);
  let bySettlement = keeps ? RECORDED_WRITE_SITES.get(list) : null;
  if (keeps && !bySettlement) RECORDED_WRITE_SITES.set(list, bySettlement = new WeakMap());
  let split = bySettlement?.get(settlement);
  // a list the census extends after a read asked (`finalizeMutationSet`) is split again
  if (split?.size !== list.length) {
    const live = list.includes(null) ? null : list.filter(write => !settled?.get(write));
    split = { size: list.length, live };
    bySettlement?.set(settlement, split);
  }
  return split;
}

// Direct program statements run in order. Proving a read precedes the first store
// proves it precedes them all, even when the census recorded the stores out of order.
function inheritedWriteOrder(record) {
  if (record.live.length < 2) return record.live;
  if (record.order !== undefined) return record.order;
  let first;
  for (const write of record.live) {
    const statement = MUTATION_WRITE_PATHS.get(write)?.parentPath;
    if (statement?.node.type !== 'ExpressionStatement' || statement.parentPath?.node.type !== 'Program'
      || typeof write.start !== 'number') {
      return record.order = writesPastCeiling(record.live) ? null : record.live;
    }
    if (!first || write.start < first.start) first = write;
  }
  return record.order = [first];
}

// --- the pre-pass skeleton (shared by both plugins) ---

// the cheap shape census gates the whole pass: only files that actually monkey-patch pay for
// the scoped traverse + canonical receiver resolution. each plugin runs its own traversal
// dialect over `handleSite` (null when the gate is closed) and calls `finalize` after it
export function beginMutationPrePass({ rootNode, adapter, census = null, resolveStaticKey = null }) {
  const mutated = new Set();
  const candidateNodes = census?.mutationCandidateNodes;
  if (census?.mutationRoots?.uncountedWrite) UNCOUNTED_WRITES.add(mutated);
  if (!(census ? census.hasMutationShapes : hasMutationCandidateShapes(rootNode, adapter.packages))) {
    candidateNodes?.clear();
    return { mutated, handleSite: null, finalize: null };
  }
  const { handleSite, finalizeMutationSet, sites } = createMutationSiteHandler({
    rootNode,
    adapter,
    mutated,
    resolveStaticKey,
    census,
    restCopies: RECORDED_MUTATION_ROOTS.get(rootNode)?.restCopies,
  });
  MUTATION_WRITE_SITES.set(mutated, sites);
  // the pass runs before the census it builds is visible, so a decision it asks may take a slot the census
  // marks written for a served one: each step is a re-entrant question, whose answers no per-node memo keeps
  // and a guard's settling keeps for the steps of the pass alone (`withReentrantQuestion`)
  function handleNarrowedSite(path) {
    if (candidateNodes?.size && !candidateNodes.has(path.node)) return;
    return withReentrantQuestion(() => handleSite(path), 'census');
  }
  function finalizeNarrowed() {
    try {
      return withReentrantQuestion(finalizeMutationSet, 'census');
    } finally {
      // Admission is needed only during this pass. A later collection uses the full fallback.
      candidateNodes?.clear();
    }
  }
  return { mutated, handleSite: handleNarrowedSite, finalize: finalizeNarrowed };
}

// the parser-agnostic mutation-site visitor set: member visits classify destructure-LHS / for-x
// contexts; the HOST visits classify delete / update / assignment with a downward wrapper peel
// (stacked parens / TS casts); a bare-identifier for-x LHS assigns a global slot per iteration -
// no member/assignment node exists for it, so the statement itself is the classification site.
// Babel keeps separate Optional* node types for the same sites.
export function mutationSiteVisitors(handleSite, memberVisits = true, babel = false) {
  // A host already records a direct assignment's member on the assignment path. Update and
  // delete also have a distinct record on the immediate member path; keep both in visit order.
  function visitArgument(path) {
    handleSite(path);
    if (!memberVisits && isMemberAccessNode(path.node.argument)) handleSite(path.get('argument'));
  }
  return {
    ...memberVisits && { MemberExpression: handleSite },
    CallExpression: handleSite,
    AssignmentExpression: handleSite,
    UpdateExpression: visitArgument,
    UnaryExpression(path) {
      if (path.node.operator === 'delete') visitArgument(path);
    },
    ForOfStatement: handleSite,
    ForInStatement: handleSite,
    ...babel && { OptionalCallExpression: handleSite },
    ...babel && memberVisits && { OptionalMemberExpression: handleSite },
  };
}

// Keep ordinary property names distinct from the wildcard and both iterator protocol slots.
function slotSegment(key) {
  if (key === null) return '*';
  if (key === Symbol.iterator) return '~i';
  if (key === Symbol.asyncIterator) return '~a';
  return typeof key === 'string' && /[*.~]/.test(key)
    ? key.replaceAll('~', '~0').replaceAll('.', '~1').replaceAll('*', '~2') : key;
}

function containerSlotKey(root, keys) {
  let result = root;
  for (const key of keys) result += `.${ slotSegment(key) }`;
  return result;
}

// the map keys a container read walks through, root first: `('w', ['a', 'b'])` asks about `w`,
// `w.a` and `w.a.b`. one spelling for both readers, and the reason a single key is still accepted -
// most reads stand one hop off their container
function slotPathPrefixes(object, keyPath) {
  const keys = Array.isArray(keyPath) ? keyPath : [keyPath];
  const prefixes = [object];
  for (const key of keys) prefixes.push(`${ prefixes.at(-1) }.${ slotSegment(key) }`);
  return prefixes;
}

// does the mutation census's written-container record say a write may replace the slot `keyPath` of a container
// filed under one of `recordKeys`: a write through a receiver no name spells by a key of the path
// (`UNROOTED_WRITE_KEYS`), or a record at any PREFIX of the path - a write there replaces the subtree the rest of
// it reads through, so the whole ladder is asked (`w.a = X` and `w.a.b = X` both answer for a read of `w.a.b`,
// while `w.a.b = X` leaves `w.c` alone), and the wildcard at a proper prefix is "some slot under here", which
// unsettles a read THROUGH that slot, never the slot read itself: a caller about to descend into the value it
// reads asks one level deeper, at the key it reads next. ONE answer for the read side and the census alike:
// the read side's proofs that a record cannot reach its read (`clears`) only ever take one back, so the census,
// which asks with none, holds wherever the read side may leave the read as written
function containerSlotRecordWritten({ slots, unrootedKeys, depths }, recordKeys, keyPath, clears = null) {
  if (unrootedKeys?.size && (unrootedKeys.has('*') || keyPath.some(key => unrootedKeys.has(key)))) return true;
  if (!slots.size) return false;
  const keys = Array.isArray(keyPath) ? keyPath : [keyPath];
  return recordKeys.some(key => {
    const levels = depths?.get(key)?.ordered;
    const limit = !depths ? keys.length : !levels || levels[0] > keys.length ? 0 : Math.min(keys.length, levels.at(-1));
    let prefix = key;
    for (let at = 0; at < limit; at++) {
      if ((slots.has(`${ prefix }.*`) && !clears?.wildcard(key, prefix))
        || (slots.has(prefix) && !clears?.write(key, prefix))) return true;
      prefix += `.${ slotSegment(keys[at]) }`;
    }
    return slots.has(prefix) && !clears?.write(key, prefix);
  });
}

// the record keys a container is asked by: its DECLARATION where the caller hands the declaring
// node (the receiver walk does), else every declaration of that name in the file - the
// conservative union a name-only question deserves. An unindexed declaration owns no records;
// falling back to its name would borrow writes from a different binding.
function containerRecordKeys(index, object, ownerNode) {
  // A query with no owner checks only writes through unnamed receivers.
  if (object === null && !ownerNode) return [];
  if (!index) return [object];
  const owned = ownerNode ? index.owners.get(nodePositionKey(ownerNode) ?? ownerNode) : null;
  return ownerNode ? (owned ? [owned] : []) : index.byName.get(object) ?? [];
}

// At an unrecorded depth neither an exact slot nor its parent's wildcard can add a value.
// Property names escape their dots, so separators count actual path segments.
function recordedSlotDepths(index, writtenContainerSlots) {
  if (index.slotDepths) return index.slotDepths;
  const depthsByRoot = new Map();
  for (const record of writtenContainerSlots.keys()) {
    const first = record.indexOf('.');
    if (first === -1) continue;
    const root = record.slice(0, first);
    let depths = depthsByRoot.get(root);
    if (!depths) depthsByRoot.set(root, depths = { levels: new Set(), ordered: null });
    depths.levels.add(record.split('.').length - 1);
  }
  for (const depths of depthsByRoot.values()) depths.ordered = [...depths.levels].sort((a, b) => a - b);
  return index.slotDepths = depthsByRoot;
}

// the KNOWN written value nodes reaching a slot of the containers `keys` names in the written-slot
// record: direct writes to the named slot plus unknown-slot (dynamic-key) writes, which may land
// anywhere on the container
function recordedSlotWriteValues(slots, keys, keyPath, depths) {
  const values = [];
  for (const key of keys) {
    const path = Array.isArray(keyPath) ? keyPath : [keyPath];
    const max = depths ? depths.get(key)?.ordered.at(-1) ?? 0 : Infinity;
    const complete = path.length <= max;
    const prefixes = slotPathPrefixes(key, complete ? path : path.slice(0, Math.max(0, max - 1)));
    const exact = prefixes.at(-1);
    if (complete) values.push(...slots.get(exact) ?? []);
    // ... plus the unknown-slot writes at every prefix, which may land anywhere below it
    for (const prefix of prefixes) {
      if (!complete || prefix !== exact || exact.endsWith('.*')) values.push(...slots.get(`${ prefix }.*`) ?? []);
    }
  }
  return values;
}

// --- the parser-agnostic adapter core ---

// the shared half of the emitter adapter contract: the mutation / written-slot gates and the
// package view, closed over the same callbacks both plugin adapters receive. `buildHostMembers`
// returns the host-specific scope machinery (it may close over the adapter it is handed - the
// members only run after composition); `packages` stays a getter, so composition must go through
// property descriptors - a spread would freeze the packages view at creation time.
// `parameterCallSites` is the type engine's caller census, exposed on the adapter for the
// destructure lanes that mirror a PARAMETER's receiver from the callers this file spells
export function createDetectionAdapter({
  method = null,
  isOptedOut = () => false,
  getNativeRealmReads = () => null,
  getInjector = null,
  resolvePure = null,
  globalEntryIsProvided = null,
  isEntryCarried = null,
  isEntryAvailable = null,
  getMutatedStatics = () => null,
  getWrittenContainerSlots = () => null,
  getContainerSlotIndex = () => null,
  getPackages = () => null,
  getMutationRoots = () => null,
  parameterCallSites = null,
  collectBindingReferences = null,
  returnedObjectStaysLocal = () => false,
  resolveConstantSelection = null,
}, buildHostMembers) {
  // Resolve only the census sites for a queried predicate. All reads of the same slot share the answer.
  const resolvedGuardWrites = new WeakMap();
  function writesGuard(sites, slot, roots, read, object, key) {
    if (!sites?.size) return false;
    let mutated = resolvedGuardWrites.get(sites);
    if (!mutated) {
      mutated = new Set();
      if (read.path) resolvedGuardWrites.set(sites, mutated);
      const census = GUARD_WRITE_CENSUS.get(roots);
      const handler = createMutationSiteHandler({
        rootNode: census.containerSlotIndex.programNode,
        adapter,
        mutated,
        census,
        restCopies: roots.restCopies,
        typeGuard: true,
      });
      withReentrantQuestion(() => {
        for (const site of sites) {
          if (typeof site === 'string') {
            mutated.add(mutatedStaticKey(site, slot ?? MUTATED_MEMBERS_UNKNOWN));
            continue;
          }
          const path = read.path && pathOfNode(read.path, site);
          if (path) handler.handleSite(path);
        }
        handler.finalizeMutationSet();
      }, 'census');
    }
    return isMutatedStaticPair(object, key, mutated);
  }
  const callWriteSummaries = new WeakMap();
  function parameterWrites(fn, index) {
    let summaries = callWriteSummaries.get(fn);
    if (!summaries) callWriteSummaries.set(fn, summaries = new Map());
    if (!summaries.has(index)) summaries.set(index, parameterMemberUses(fn, index, referencesArgumentsObject(fn), false, true)?.writes);
    return summaries.get(index);
  }

  // Two parameters can forward the writer and its target through the same call. Its body
  // may never run. Only add possible values, never use these writes to kill the initializer.
  function callbackWrites(fn, index, args, anchor, census) {
    const params = dropLeadingThisParam(fn.params);
    const target = params[index];
    if (target?.type !== 'Identifier' || args.every((arg, at) => at === index || !census.localCallee(arg))) return [];
    const paramPath = pathOfNode(anchor, target);
    if (!paramPath) return [];
    const writes = [];
    const references = collectBindingReferences?.(paramPath, target.name);
    if (references) for (const ref of references) {
      const call = ref.parentPath?.node;
      if (call?.type !== 'CallExpression' || call.callee.type !== 'Identifier') continue;
      const at = call.arguments.indexOf(ref.node);
      const source = adapter.getBinding({ scope: ref.scope, name: call.callee.name, path: ref, read: call.callee });
      const slot = params.indexOf(source?.path?.node ?? source?.node);
      const writer = slot === -1 || at === -1 ? null : census.localCallee(args[slot]);
      if (writer) writes.push(...parameterWrites(writer, at) ?? []);
    }
    return writes;
  }
  const callsByBind = new WeakMap();
  // A closed bound function writes at its calls. Its uses belong to the binding;
  // only their ordering against a particular read needs checking again.
  function boundCallSites(call, anchor, bound, census) {
    if (callsByBind.has(bound)) return callsByBind.get(bound);
    const path = pathOfNode(anchor, call);
    if (!path) return null;
    if (census.maySkipInvokedBody(call, bound.pairing)) {
      // A direct call of the writer doesn't hand it out or change its bind method.
      const { name } = bound.pairing.callee;
      const binding = name && adapter.getBinding({ scope: path.scope, name, path });
      const owner = binding?.scope?.block ?? binding?.scope?.path?.node;
      const refs = bindingDeclarationPath(binding)?.node === bound.callee && !programTopLevelIsRealm(owner)
        && collectBindingReferences?.(path, name, { closed: true });
      if (!refs || writesPastCeiling(refs)
        || refs.some(ref => ref.node !== bound.pairing.callee && !isCallShape(immediateInvocationOf(ref)?.node))) {
        callsByBind.set(bound, null);
        return null;
      }
    }
    if (valueIsDroppedAt(path)) return [];
    const holder = peelTransparentExprAncestorPath(path).parentPath;
    if (holder?.node.type !== 'VariableDeclarator' || holder.node.id.type !== 'Identifier'
      || holder.parentPath?.node.kind !== 'const' || holder.parentPath.parentPath?.node.type === 'ExportNamedDeclaration') return null;
    const owner = findNearestVarScopeOwner(holder);
    if (owner?.node.type === 'Program' && programTopLevelIsRealm(owner.node)) return null;
    const refs = collectBindingReferences?.(holder, holder.node.id.name, { closed: true });
    if (!refs) return null;
    let sites = [];
    for (const ref of refs) {
      if (valueIsDroppedAt(ref)) continue;
      const site = immediateInvocationOf(ref)?.node;
      if (!isCallShape(site) || writesPastCeiling(refs)) {
        sites = null;
        break;
      }
      sites.push(site);
    }
    callsByBind.set(bound, sites);
    return sites;
  }
  const callReadSummaries = new WeakMap();
  const readSlotMembers = new WeakMap();
  // an aliased write's definiteness for one slot, per var-scope owner of the reads that ask
  // (`definiteWrites`)
  const definiteAliasedWrites = new WeakMap();
  // The common owner, and the owner at each store when the mutation census needs them, per scope and naming function.
  const agreedSlotWriteNames = new WeakMap();
  // ... and a slot's writes as that owner's source spells them (`liveWrites`), one list per slot
  const liveSlotWrites = new WeakMap();

  // Every handout must have a known site after this read; an unplaced write keeps the wildcard live.
  function containerEscapesFollowRead(index, wildcard, binding, usagePath, usageNode, allowAliased = false, deferredWriteFollows = null) {
    if (!binding) return false;
    const loop = index?.iterationSites?.get(wildcard);
    const calls = loop ? [loop] : index?.escapes.get(wildcard)?.map(escape => !escape?.aliased || allowAliased ? escape?.call : null);
    return calls?.length && calls.every(Boolean) && noReassignmentReachesUsage({
      reassignmentNodes: calls,
      usagePath,
      usageNode,
      bindingScopeNode: binding.scope?.block ?? binding.scope?.path?.node,
      bindingAnchor: bindingLoopAnchor(binding),
      deferredWriteFollows,
    });
  }

  // A private class cannot be constructed or handed out before it first leaves its definition.
  // Count every external reference, not only `new`: an alias, method call or opaque handout can
  // construct it too. Deferred class bodies stay private until then; definition-time slots do not.
  // Potential callers use the shared write-proof budget, avoiding a reference scan at every read of a large class.
  function classExposureFollowsRead(declaration, usagePath, usageNode, binding) {
    const classNode = CLASS_NODE_TYPES.has(declaration?.type) ? declaration : unwrapRuntimeExpr(declaration?.init);
    const bindingOwner = binding.scope?.block ?? binding.scope?.path?.node;
    if (!CLASS_NODE_TYPES.has(classNode?.type) || isReassignedBeyondDeclarator(binding)
      || bindingOwner?.type === 'Program' && programTopLevelIsRealm(bindingOwner)) return false;
    const anchor = pathOfNode(usagePath, declaration);
    const refs = anchor && collectBindingReferences?.(anchor, declaration.id.name, { closed: true });
    if (!refs || writesPastCeiling(refs)) return false;
    const read = usageNode ?? usagePath.node;
    const receiver = isMemberAccessNode(read) ? unwrapRuntimeExpr(read.object) : null;
    for (const ref of refs) {
      if (!ref.node) return false;
      if (ref.node === receiver || isTSTypeOnlyIdentifierPath(ref)) continue;
      let member = ref;
      for (; member.parentPath?.node && member.parentPath.node !== classNode.body; member = member.parentPath) { /* class member */ }
      if (member.parentPath?.node === classNode.body && member.node.type !== 'StaticBlock'
        && !(member.node.static && CLASS_FIELD_TYPES.has(member.node.type))) {
        let slot = ref;
        for (; slot.parentPath && slot.parentPath !== member; slot = slot.parentPath) { /* member slot */ }
        if (!definitionTimeSlotOf(member.node, slot.node)) continue;
      }
      if (!noReassignmentReachesUsage({
        reassignmentNodes: [ref.node],
        usagePath,
        usageNode,
        bindingScopeNode: bindingOwner,
        bindingAnchor: bindingLoopAnchor(binding),
      })) return false;
    }
    return !classCarriesDecorators(classNode) && !classReachesItselfUnnamed(classNode);
  }
  // Resolve each RHS in its own scope once per slot and reading frame. The mutation census
  // also needs individual answers when different writes reach different reads.
  function slotWriteNames(writes, slotKey, usagePath, nameValue, bySite, assignWrites, key) {
    const owner = findNearestVarScopeOwner(usagePath);
    let bySlot = owner && agreedSlotWriteNames.get(owner.node);
    if (owner && !bySlot) agreedSlotWriteNames.set(owner.node, bySlot = new Map());
    let byNamer = bySlot?.get(slotKey);
    if (bySlot && !byNamer) bySlot.set(slotKey, byNamer = new Map());
    if (byNamer?.has(nameValue)) return byNamer.get(nameValue);
    const paths = owner && ownerWritePathIndex(owner);
    const names = bySite ? new Map() : null;
    let agreed;
    for (const write of writes) {
      const assign = assignWrites?.get(write);
      const value = write.operator === '=' ? write.right : assign?.values.get(key);
      const path = paths?.get(write)
        ?? (assign ? pathOfNode(usagePath, write) : enclosingOwnerWritePath(usagePath, write));
      const name = value && path ? nameValue(installedWriteValue(value), path, adapter) ?? null : null;
      if (agreed === undefined) agreed = name;
      else if (agreed !== name) agreed = null;
      if (names) names.set(write, name);
      else if (!agreed) break;
    }
    const answer = { agreed, names };
    byNamer?.set(nameValue, answer);
    return answer;
  }
  // the census record keys a container is filed under: its owning declaration's, or every one its name has
  function containerKeys(object, ownerNode) {
    return containerRecordKeys(getContainerSlotIndex?.(), object, ownerNode);
  }
  // the containers a declaration's slot proofs read, a proof holding where it holds for each: what its init
  // installs, a selection read as the operand the build takes (`decidedSelectionValue`) - every arm that may
  // run where it takes none - its tests asked in the declaration's scope. a proof with no read to stand at
  // has no scope to ask in and reads the init as spelled
  function heldContainers(ownerNode, usagePath) {
    const init = installedWriteValue(ownerNode?.init ?? null);
    if (!usagePath || !getFallbackBranchSlots(init)) return [init];
    const binding = ownerNode.id?.type === 'Identifier' ? adapter.getBinding({
      scope: usagePath.scope,
      name: ownerNode.id.name,
      path: usagePath,
    }) : null;
    const ctx = { scope: aliasDeclScope(binding, usagePath.scope), adapter, path: usagePath };
    const held = decidedSelectionValue(init, ctx);
    const arms = getFallbackBranchSlots(held) ? flattenBranchingValueNodes([held], { ctx: { ...ctx, liveArmsOnly: true } }) : [];
    return arms.length ? arms : [held];
  }
  // do the entries behind the global or static `meta` names, in the flavor this build injects, all pass
  // `has`: null where core-js defines none
  function everyEntry(meta, has) {
    const dependencies = resolveBuiltIn(meta)?.desc?.[method === 'usage-pure' ? 'pure' : 'global']?.dependencies;
    return dependencies?.length ? dependencies.every(entry => !!has?.(entry)) : null;
  }
  // a lookup of the decision member below is in flight (`decidedSelection`)
  let rootLookups = 0;
  // ... each one runs guarded: it can re-enter that member through the alias pre-pass
  function rootLookup(lookup) {
    rootLookups++;
    try {
      return withReentrantQuestion(lookup, 'root');
    } finally {
      rootLookups--;
    }
  }
  const adapter = {
    get latePureNamespaces() { return getInjector?.()?.latePureNamespaces; },
    // A hoisted accessor can read an unshadowed program binding even during cyclic module initialization.
    programObjectAccessor(path) {
      const program = pathOfNode(path, rootProgramOf(path));
      const injector = getInjector?.();
      if (program?.node.type !== 'Program' || !injector || program.node.sourceType === 'script' || programTopLevelIsRealm(program.node)
        || adapter.hasBinding({ scope: program.scope, name: 'Object', path: program })) return null;
      const name = injector.objectAccessorName ?? injector.inheritedObjectAccessor?.(path.scope);
      return {
        name,
        declare: () => name ?? (injector.objectAccessorName ??= injector.uniqueName('_getObject')),
      };
    },
    isKnownGlobalName,
    providesGlobal(name) {
      return NATIVE_STATIC_OWNERS.has(name) || method === 'usage-global' && !!globalEntryIsProvided?.(name);
    },
    // does a directive the user wrote (`core-js-disable-line` and kin) cover this node: nothing there is
    // rewritten, so a read there is served by nothing this build does
    isOptedOut,
    get nativeRealmRead() { return getNativeRealmReads(); },
    // how this build guarantees the global or static `meta` names - the one backing every canon deciding
    // a user's selection asks (`servedRead`): `{ substituted: true }` where pure respells the read,
    // `{ substituted: false }` where the data subset the build is configured for carries what is behind it
    // (`isEntryAvailable`, whatever the targets and the user's filter say) - or null where it does not, or
    // no build is wired. A prior pass's native capture also returns null here: its fallback must survive.
    served(meta, path, read = undefined) {
      if (method === 'usage-pure' && getInjector && read?.node && path?.node?.operator === '||'
        && path.node.right.type === 'ObjectExpression' && !path.node.right.properties.length) {
        const tests = ownOutputTests(getInjector());
        if (tests.programMayHoldOwnOutput(rootProgramOf(path), true) && originalStaticFallback(path, read.node, tests)) return null;
      }
      if (method === 'usage-pure' && resolvePure?.(meta, path, read)?.kind === (meta.kind === 'global' ? 'global' : 'static')) {
        return { substituted: true };
      }
      return everyEntry(meta, isEntryAvailable) ? { substituted: false } : null;
    },
    // can this build spell the global or static `meta` names - every entry behind it carried (`isEntryCarried`:
    // at the mode, and in pure kept by the user's `exclude`): one the set does not carry (a proposal below the
    // mode, a constructor pure is told not to substitute) is no value of this build. a name with no definition,
    // and an adapter no build is wired to, answer true - the set decides only what core-js defines
    available(meta) {
      return !isEntryCarried || everyEntry(meta, isEntryCarried) !== false;
    },
    // ... and is it present - defined at the mode this build is configured for, whatever the targets and the
    // user's `exclude` say: a proposal below the mode counts as no built-in, an excluded constructor still does
    // - excluding it only stops loading it (`isEntryAvailable`)
    defined(meta) {
      return !isEntryAvailable || everyEntry(meta, isEntryAvailable) !== false;
    },
    // the decision this build takes of a user selection (`decidedSelection`), for the value canon, which
    // cannot import it. a `||` / `??` whose left is read through a local alias answers by its presence test
    // and the bare built-in name the alias holds (`bareBuiltInLeft`) alone: deciding that fallback in full
    // walks the alias's own chain again at every level. the lookups telling an alias apart (a minted import's
    // binding names a global) and walking it to the name it holds can re-enter here through the alias pre-pass
    // (`var P = P || Legacy`), and a re-entered ask answers by the presence test alone
    decidedSelection(node, ctx) {
      const constant = resolveConstantSelection?.(node, ctx.path);
      if (constant) return constant;
      const left = node?.type === 'LogicalExpression' && node.operator !== '&&' ? unwrapRuntimeExpr(node.left) : null;
      const root = left && runtimeChainRoot(left);
      if (root?.type === 'Identifier') {
        if (rootLookups) return presenceDecision(node, ctx);
        const binding = rootLookup(() => adapter.getBinding?.({ scope: ctx.scope, name: root.name, path: ctx.path }));
        if (binding && !binding.polyfillHint) {
          return presenceDecision(node, ctx)
            ?? (rootLookup(() => bareBuiltInLeft(left, ctx)) ? { skip: 'right', fold: 'left', substituted: false } : null);
        }
      }
      return decidedSelection(node, ctx);
    },
    // ... and the same decision asked as a guard's settling (`decidedGuards`): afresh, an outermost presence
    // question wherever the ask that reached it stands (`withFreshPresenceQuestion`)
    settledSelection(node, ctx) {
      return withFreshPresenceQuestion(() => adapter.decidedSelection(node, ctx));
    },
    // ... and the one a default holds, asked of its path: dead where the build fills the slot it defaults
    // (`defaultDroppedAsDead`)
    droppedDefault(path) {
      return defaultDroppedAsDead(path, { adapter, resolvePure });
    },
    parameterCallSites,
    collectBindingReferences,
    // Scope trackers may still expose a pattern after its extraction is committed.
    // The source walker retains the original binding's write and availability checks.
    emittedBindingSources: new WeakMap(),
    recordEmittedBindingSource(declarator, name, source) {
      if (declarator?.type !== 'VariableDeclarator' || !name || !source) return;
      let sources = adapter.emittedBindingSources.get(declarator);
      if (!sources) adapter.emittedBindingSources.set(declarator, sources = new Map());
      sources.set(name, source);
    },
    returnedContainerWriteCandidates,
    // the discard canon's read half, carried where every layer's scoped question reaches it: the hook
    // `mayHaveSideEffects` asks of a member read when its caller hands a `ctx`
    readRunsAccessor,
    parameterStaticSources: new WeakMap(),
    // the provider mode this adapter serves. only `usage-pure` rewrites a proxy-global alias to
    // a receiver-less helper (dropping the receiver), so the shared resolver gates the
    // assignment-dominates-use soundness check on it; global / entry modes keep the call site and
    // inject side-effect imports, which is sound regardless of where the alias was assigned
    method,
    // a static the user monkey-patches is not a polyfillable static (pure only): detection
    // leaves its receiver to the identifier machinery so the patch and the reads share the
    // injected constructor object - save for a `read` (`{ node, path }`) a write of the pair computes
    // from (`readFeedsOwnSlotWrite`: `X.y = X.y || patch`) or one that runs before every write of the
    // pair, and for any read, or none, where no write of the pair ever runs in this build
    // (`slotReadPrecedesItsWrites`). ONE gate for every binding pipeline that holds a read, and the
    // name's answer for every one that holds none. the path may anchor the read from elsewhere (an
    // alias's use for its capture), and only one standing over the read climbs to the write it computes
    isMutatedStatic(object, key, read = null, firstRead = false) {
      if (method !== 'usage-pure') return false;
      const mutatedSet = getMutatedStatics();
      if (!isMutatedStaticPair(object, key, mutatedSet)) return false;
      const staticOwner = hasOwnStaticDefinition(object, key) ? object : inheritedStaticOwner(object, key);
      const allowsOwnSlotRead = isCanonicalGlobalObject(object)
        || !mutatedSet.has(mutatedStaticKey('globalThis', object))
        || slotReadPrecedesItsWrites({ object: 'globalThis', key: object, read, mutatedSet, adapter, firstRead })
        || Boolean(staticOwner) && adapter.available({ kind: 'property', object: staticOwner, key, placement: 'static' });
      return !(read?.path && (read.path.node === read.node || nodeRangeContains(read.path.node, read.node))
          && allowsOwnSlotRead
          && readFeedsOwnSlotWrite(read.path, {
            objectName: object,
            keyName: key,
            scope: read.path.scope,
            adapter,
            path: read.path,
          }))
        && !slotReadPrecedesItsWrites({ object, key, read, mutatedSet, adapter, firstRead });
    },
    originalRealmCapture(node) { return originalRealmCaptures.get(getMutatedStatics())?.get(node); },
    originalRealmBinding(binding) { return adapter.originalRealmCapture(bindingDeclarationPath(binding)?.node)?.realmBinding; },
    // A selected mutator can become a direct import on a later pass.
    // Ask the same question about its source in either form.
    hasDynamicRealmWrite(path = null) {
      if (getMutationRoots()?.dynamicRealmWriters) return true;
      const mutatedSet = getMutatedStatics();
      const sites = MUTATION_WRITE_SITES.get(mutatedSet)?.get(mutatedStaticKey('globalThis', MUTATED_MEMBERS_UNKNOWN));
      if (!sites) return false;
      const record = recordedWriteSites(sites, settleCensusWrites({ mutatedSet, adapter }));
      if (!record.live) return true;
      // A later store cannot reach a single top-level read. A callable frame
      // or loop can see a previous invocation's write at the same location.
      if (path && !UNCOUNTED_WRITES.has(mutatedSet) && findNearestVarScopeOwner(path)?.node.type === 'Program') {
        const order = inheritedWriteOrder(record);
        if (order && readRunsBeforeWrites({ readNode: path.node, anchorPath: path, writes: order })
          && !readRunsDeferredWithin(path, rootProgramOf(path)) && !usageCrossesLoopBackEdgeReassign(path, order)) return false;
      }
      return record.dynamic ??= record.live.some(site => {
        if (!isCallShape(site) || !UNCOUNTED_WRITES.has(mutatedSet)) return true;
        const sitePath = MUTATION_WRITE_PATHS.get(site);
        const program = sitePath && rootProgramOf(sitePath);
        const store = CALL_BUILTINS.get(program)?.get(site);
        if (!store || store.method !== 'assign' && store.method !== 'defineProperties') return store;
        const aliases = CTOR_ALIAS_INITS.get(program);
        const entries = mutatorInstalledValues(store.namespace, store.method, store.args);
        return dynamicStoreKeys(aliases, entries, store.method, store.args, ALIAS_SCOPE_FACTS.get(aliases)?.realmRoots);
      });
    },
    // Compare the captured receiver with the original constructor. A separate
    // possible method store also needs the original method, even if callable.
    unknownRealmStaticWriter(object, key, path, existing) {
      if (!getInjector || !path || !adapter.hasDynamicRealmWrite(path)) return null;
      const set = getMutatedStatics();
      const sites = MUTATION_WRITE_SITES.get(set)?.get(mutatedStaticKey('globalThis', MUTATED_MEMBERS_UNKNOWN));
      const wild = recordedWriteSites(sites, settleCensusWrites({ mutatedSet: set, adapter }))?.live ?? [];
      const dynamic = { writers: getMutationRoots()?.dynamicRealmWriters, set, adapter };
      const receiverWriter = {
        receiverInitial: originalSlotWriter('globalThis', object, path, wild, getInjector, dynamic).initial,
      };
      // Restoring a constructor does not clear a write to its method, or imply one.
      const previous = existing?.receiverWriter ? existing.method : existing?.receiverInitial ? null : existing;
      if (!previous && !UNCOUNTED_WRITES.has(set)) return receiverWriter;
      return {
        receiverWriter,
        method: previous?.initial || previous?.flag && !UNCOUNTED_WRITES.has(set) ? previous
          : { ...originalSlotWriter(object, key, path, wild, getInjector, dynamic), flag: previous?.flag },
      };
    },
    // A read before every store on first entry can see a completed store on re-entry.
    repeatedGlobalWriter(key, path, node = path.node, compare = false) {
      const object = 'globalThis';
      const mutatedSet = getMutatedStatics();
      if (!getInjector || !isMutatedStaticPair(object, key, mutatedSet)) return null;
      let writer = null;
      slotReadPrecedesItsWrites({
        object,
        key,
        read: { node, path },
        mutatedSet,
        adapter,
        onRepeat(live, needsFlag) {
          const observed = !MUTATION_WRITE_SITES.get(mutatedSet)?.has(mutatedStaticKey(object, MUTATED_MEMBERS_UNKNOWN))
            && observedStaticStores({ live }, object, key, path, adapter, getInjector);
          if (needsFlag && !observed) return;
          writer = compare || !observed ? originalSlotWriter(object, key, path, live, getInjector) : observed;
          if (compare && observed) writer.flag = observed.flag;
        },
      });
      return writer;
    },
    // A mirror or a sibling extraction needs both the original-receiver test and its static entry.
    repeatedStaticFallback(meta, path) {
      const mutated = getMutatedStatics();
      if (!mutated?.size) return null;
      const writer = repeatedStaticWriter({
        object: meta.object,
        key: meta.key,
        path,
        mutated,
        adapter,
        getInjector,
        resolvePure,
        capturedAlias: meta.capturedStaticAlias,
      });
      if (!writer) return null;
      const pure = resolvePure?.({ ...meta, inheritedFallbackOwner: path.node }, path);
      return pure?.kind === 'static' ? { missingKey: meta.key, selectedWriter: writer, staticPure: pure } : null;
    },
    // Prefer a proven installer choice. With an unknown choice, an own or inherited
    // slot (even one set to undefined) can carry the user-installed value.
    staticInstallMayBeMissing(object, key, path, receiver = null, guardedReceiver = false, fallback = null, capturedAlias = false) {
      const mutated = getMutatedStatics();
      if (!mutated?.size) return false;
      const repeated = fallback && repeatedStaticWriter({ object, key, path, mutated, adapter, getInjector, resolvePure, capturedAlias });
      if (repeated) {
        fallback.selectedWriter = repeated;
        return true;
      }
      const read = { node: path.node, path };
      // A realm member is itself a global. Wrapping it as a static would claim its own guard.
      if (POSSIBLE_GLOBAL_OBJECTS.has(object) || isMutatedGlobalSlot(adapter, object, read)) return false;
      function observe(record, other = null, definingOwner = null) {
        if (fallback && getInjector && !fallback.selectedWriter) {
          const owner = definingOwner ?? object;
          // Rebinding the base's global name leaves the derived constructor's prototype intact.
          const rebound = definingOwner && isMutatedGlobalSlot(adapter, definingOwner, read);
          const observed = !rebound && observedStaticStores(other ?? record, owner, key, path, adapter, getInjector);
          if (!other && observed) fallback.selectedWriter = observed;
          else {
            const writer = originalSlotWriter(object, key, path, other ? [...record.live, ...other.live] : record.live, getInjector);
            if (other && observed) writer.flag = observed.flag;
            fallback.selectedWriter = writer;
          }
        }
        return true;
      }
      function observeWild(target, definingOwner = null) {
        const wild = mutatedStaticKey(target, MUTATED_MEMBERS_UNKNOWN);
        if (!mutated.has(wild)) return null;
        const all = MUTATION_WRITE_SITES.get(mutated);
        const settled = settleCensusWrites({ mutatedSet: mutated, adapter });
        const record = recordedWriteSites(all?.get(wild), settled);
        const pair = mutatedStaticKey(target, key);
        if (!NATIVE_STATIC_OWNERS.has(target) || !record?.live?.length
          || !possibleStaticInstall(record, null, target, key, path, adapter, true)) return false;
        if (!mutated.has(pair)) return observe(record, null, definingOwner);
        const named = recordedWriteSites(all?.get(pair), settled);
        const possible = POSSIBLE_STATIC_INSTALLS.get(mutated)?.get(pair);
        return !!named?.live?.length && possibleStaticInstall(named, possible, target, key, path, adapter, false)
          && observe(record, named, definingOwner);
      }
      const ownWild = observeWild(object);
      if (ownWild !== null) return ownWild;
      const direct = mutated.has(mutatedStaticKey(object, key));
      const owner = direct ? object : inheritedStaticOwner(object, key);
      if (!owner) return false;
      if (!direct) {
        const baseWild = observeWild(owner, owner);
        if (baseWild !== null) return baseWild;
      }
      const pair = mutatedStaticKey(owner, key);
      const possible = POSSIBLE_STATIC_INSTALLS.get(mutated)?.get(pair);
      const native = direct && NATIVE_STATIC_OWNERS.has(object);
      if (direct && !possible && !native) return false;
      const sites = MUTATION_WRITE_SITES.get(mutated)?.get(pair);
      const record = recordedWriteSites(sites, settleCensusWrites({ mutatedSet: mutated, adapter }));
      if (!record?.live?.length) return false;
      if (direct) {
        if (possible && (record.allPossible ??= record.live.every(write => possible.has(write)))) {
          if (guardedReceiver && selectedInstallProbe(record, path, adapter)) return false;
          if (fallback && record.live.length === 1 && receiver?.type === 'Identifier' && receiver.name === object) {
            const writer = selectedStaticWriter(record.live[0], object, key, path, adapter);
            if (writer === true) return false;
            fallback.selectedWriter = writer;
          }
          if (native) return observe(record);
          // A substituted global can already carry the patched static in its selected namespace.
          if (!native && receiver && !isOptedOut(receiver, true)
            && writeTargetsReadSlot(receiver, { objectName: 'globalThis', keyName: object, scope: path.scope, adapter, path })) {
            const entry = resolvePure?.({ kind: 'global', name: object }, path)?.entry;
            if (entry && (record.carriedStatic ??= namespaceEntryCarriesStatic(`${ getInjector?.()?.mode }/${ entry }`, object, key))) return false;
          }
          return true;
        }
        if (!native) return false;
        const missing = possibleStaticInstall(record, possible, object, key, path, adapter, false);
        return missing && observe(record);
      }
      // Only a store that certainly lands on this constructor can prove the slot present.
      const order = inheritedWriteOrder(record);
      if (order && !mutated.has(mutatedStaticKey('globalThis', owner))) {
        const definite = record.definite ??= order.filter(write => {
          if (write.operator === '&&=' || possible?.has(write)) return false;
          const target = staticInstallTarget(write, rootProgramOf(path));
          if (!target) return false;
          const at = lookupReadPath(MUTATION_WRITE_PATHS.get(write), target);
          return writeTargetsReadSlot(target, { objectName: 'globalThis', keyName: owner, scope: at.scope, adapter, path: at });
        });
        if (definite.length && reassignmentDominatesUsage({
          reassignmentNodes: definite,
          usagePath: path,
          beforeNode: path.node,
          climb: true,
        })) return false;
      }
      return allStaticInstalls(record, path) && observe(record, null, owner);
    },
    // Nested writes through a class instance, keyed by the method and field they replace.
    get fieldMemberWrites() {
      return getContainerSlotIndex?.()?.fieldMemberWrites;
    },
    // A write to an explicitly imported constructor affects that object alone. Keep the actual slot
    // live even for a possible write: its initial contents belong to the entry the source selected.
    isWrittenImportedSlot(source, key, path, read) {
      const sources = getContainerSlotIndex?.()?.importedWrites?.get(key);
      if (!sources) return false;
      source ||= importedReceiverSource(read, { scope: path?.scope, adapter, path });
      const calls = sources.get(source);
      return !!calls && (writesPastCeiling(calls) || !noReassignmentReachesUsage({
        reassignmentNodes: calls,
        usagePath: path,
        usageNode: read,
        bindingScopeNode: rootProgramOf(path),
      }));
    },
    // An instance return hint assumes the method the source selected. Passing the
    // object on is not itself a write; a named store or a computed write can replace it.
    hasObservedSlotWrite(name, keys, owner, path, read) {
      const slots = getWrittenContainerSlots?.();
      if (!slots) return false;
      const index = getContainerSlotIndex?.();
      if (read?.type === 'Identifier' && keys[0] !== '__proto__' && index?.otherSlotWritten?.(read, keys, path, adapter)) return true;
      return containerKeys(name, owner).some(root => {
        const slot = containerSlotKey(root, keys);
        if (keys[0] === '__proto__' && index?.escapes.get(`${ root }.*`)?.some(escape => {
          const call = escape?.call && CALL_BUILTINS.get(index.programNode)?.get(escape.call);
          return call?.method === 'setPrototypeOf' && (call.namespace === 'Object' || call.namespace === 'Reflect')
            && unwrapRuntimeExpr(call.args[0]) === escape.argument;
        })) return true;
        return (slots.has(slot) || index?.computedWrites?.has(root)) && adapter.isWrittenContainerSlot(name, keys, owner, path, read);
      });
    },
    // A deleted own static exposes its superclass. Only an unconditional deletion with
    // no other writer proves the inheritance lookup for a replacement.
    classSlotDeletion(owner, key, path) {
      const index = getContainerSlotIndex?.();
      const root = index?.owners.get(nodePositionKey(owner) ?? owner);
      if (!root) return null;
      const slot = containerSlotKey(root, [key]);
      const writes = index.writes.get(slot);
      if (!writes?.some(write => write.type === 'UnaryExpression' && write.operator === 'delete')) return null;
      const slots = getWrittenContainerSlots();
      return writes.every(write => write.type === 'UnaryExpression' && write.operator === 'delete')
        && !slots.get(slot)?.length && !slots.has(`${ root }.*`) && !index.unrootedKeys?.has(key)
        && writes.every(write => !index.aliasedWrites.has(write))
        && reassignmentDominatesUsage({ reassignmentNodes: writes, usagePath: path, adapter }) ? 'certain' : 'possible';
    },
    // Does a recorded write or escape invalidate this container slot at the read? The record's own answer
    // (`containerSlotRecordWritten`), separately from builtin mutations, with this side's proofs that a record
    // cannot reach the read: proven later writes and escapes cannot affect an earlier capture; a closed parameter
    // pattern or the argument read itself may also preserve the selected container identity.
    // `escapeOnly` keeps later handouts but ignores named writes for global family coverage.
    // `privateKey` identifies the first slot from a source private read, not its # spelling.
    isWrittenContainerSlot(
      object,
      keyPath,
      ownerNode = null,
      usagePath = null,
      usageNode = null,
      escapePreserves = null,
      escapeOnly = false,
      privateKey = false,
    ) {
      const slots = getWrittenContainerSlots?.();
      if (!slots) return false;
      const index = getContainerSlotIndex?.();
      const depths = index && keyPath.length > 1 ? recordedSlotDepths(index, slots) : null;
      return containerSlotRecordWritten({ slots, unrootedKeys: index?.unrootedKeys, depths }, containerKeys(object, ownerNode), keyPath, {
        wildcard(key, prefix) {
          const escapes = index?.escapes.get(`${ prefix }.*`);
          if (slots.has(containerSlotKey(prefix, [Symbol.asyncIterator])) && escapes?.some(item => item?.iteration?.await)) return false;
          // The protocol read precedes iteration; an iteration-only record is not its writer.
          // Summarized at publication so many loop reads never re-scan the same escape list.
          if (keyPath.length === 1 && (keyPath[0] === Symbol.iterator || keyPath[0] === Symbol.asyncIterator) && escapes?.length
            && index.nonIterationEscapes && !index.nonIterationEscapes.has(`${ prefix }.*`)) return true;
          const binding = usagePath && adapter.getBinding({ scope: usagePath.scope, name: object, path: usagePath });
          const declaration = binding?.path?.node ?? binding?.node;
          const classNode = CLASS_NODE_TYPES.has(declaration?.type) ? declaration : unwrapRuntimeExpr(declaration?.init);
          // Handing out the class does not expose a private slot. Named writes and
          // escapes of the slot's VALUE still invalidate it through their own records.
          if (prefix === key && isPrivateClassSlot(classNode, keyPath[0], privateKey)) return true;
          if (!escapeOnly && containerEscapesFollowRead(
            index,
            `${ prefix }.*`,
            binding,
            usagePath,
            usageNode,
            escapePreserves,
            CLASS_NODE_TYPES.has(classNode?.type) ? () => classExposureFollowsRead(declaration, usagePath, usageNode, binding) : null,
          )) return true;
          // The scoped consumer can identify a captured builtin after the census.
          // Query at its capture, where this later invocation cannot change that value.
          if (prefix === key && escapePreserves && escapes?.length
            && escapes.every(escape => escape?.call
              ? escapePreserves(escape, censusCallPairing(escape.call), usagePath)
              : Boolean(escape?.store && escapePreserves(escape, null, usagePath)))) return true;
          // A pattern or a local property reader hands its leaves to the body,
          // not the container above them.
          // Reads no deeper than a named leaf retain their container identity; deeper
          // reads, rest-only captures and arguments-object access keep the escape.
          const selected = prefix === key && escapes?.length && escapes.every(escape => {
            if (escape?.aliased) return false;
            if (escape?.returnedBy) {
              return keyPath.length === 1 && heldContainers(ownerNode, usagePath).every(
                source => returnedObjectStaysLocal(escape.returnedBy, usagePath, source, keyPath[0]),
              );
            }
            const callee = escape?.call && CALL_CALLEES.get(index.programNode)?.get(escape.call);
            if (!callee) return false;
            // The indexed callee owns its syntax proof; each invocation only pairs
            // argument slots. Scanning a wide body/parameter list per call is quadratic.
            if (!callReadSummaries.has(callee)) callReadSummaries.set(callee, {
              readsArguments: referencesArgumentsObject(callee),
              memberRead: calleeParameterMemberRead(callee),
            });
            const summary = callReadSummaries.get(callee);
            if (summary.readsArguments) return false;
            const pairing = censusCallPairing(escape.call);
            const at = pairing?.argsUnknown ? -1 : pairing?.args?.indexOf(escape.argument) ?? -1;
            const pattern = at < 0 ? null : patternSlotTarget(dropLeadingThisParam(callee.params)[at]);
            if (!isDestructurePattern(pattern)) {
              if (keyPath.length !== 1) return false;
              const read = summary.memberRead;
              if (read?.paramIndex !== at || memberReadKeyName(read.member) !== keyPath[0]) return false;
              return heldContainers(ownerNode, usagePath).every(source => {
                const member = source?.type === 'ObjectExpression' && objectLiteralSlotMember(source, keyPath[0], null, readSlotMembers);
                return !!member && member.kind !== 'get' && member.kind !== 'set';
              });
            }
            let reads = false;
            walkPatternIdentifiers(pattern, id => {
              reads ||= patternRootKeyPathsFor(pattern, id.name, null)?.some(
                keys => keyPath.every((part, depth) => keys[depth] === part),
              ) ?? false;
            });
            return reads;
          });
          // Passing a member captures its identity before that invocation can write it.
          const captured = isMemberAccessNode(usageNode) && escapes?.length
            && escapes.every(escape => !escape?.aliased && escape?.argument === usageNode && escape.call === usagePath?.node)
            && prefix === containerSlotKey(key, keyPath);
          return !!(selected || captured);
        },
        // ... and writes the read precedes, including a private constructor first exposed after capture.
        write(key, prefix) {
          if (escapeOnly) return true;
          const writes = index?.writes.get(prefix);
          const binding = usagePath && adapter.getBinding({ scope: usagePath.scope, name: object, path: usagePath });
          const declaration = binding?.path?.node ?? binding?.node;
          if (!writes?.length || writes.length !== slots.get(prefix)?.length || !declaration
            || index.owners.get(nodePositionKey(declaration) ?? declaration) !== key) return false;
          const owner = findNearestVarScopeOwner(usagePath);
          let bySlot = owner && liveSlotWrites.get(owner.node);
          if (owner && !bySlot) liveSlotWrites.set(owner.node, bySlot = new Map());
          if (bySlot && !bySlot.has(prefix)) bySlot.set(prefix, writes.map(write => ownerSourceWritePath(owner, write)?.node));
          const liveWrites = bySlot?.get(prefix);
          const classNode = CLASS_NODE_TYPES.has(declaration.type) ? declaration : unwrapRuntimeExpr(declaration.init);
          const constructor = CLASS_NODE_TYPES.has(classNode?.type) && classConstructorFunction(classNode);
          return !!liveWrites?.every(Boolean) && noReassignmentReachesUsage({
            reassignmentNodes: liveWrites,
            usagePath,
            usageNode,
            bindingScopeNode: binding.scope?.block ?? binding.scope?.path?.node,
            bindingAnchor: bindingLoopAnchor(binding),
            deferredWriteFollows: constructor ? node => nodeRangeContains(constructor, node)
              && classExposureFollowsRead(declaration, usagePath, usageNode, binding) : null,
          });
        },
      });
    },
    // The initial slot value is dead only after a proven write that dominates this read.
    // Keep uncertain writes in the candidate union; they never prove the initializer dead.
    // A caller naming the replacement hands the namer of a written value (`nameValue`): every write must
    // name one constructor at its own write's scope, which the answer is then, and a write an
    // enclosing owner completes before the reading closure is created also dominates it there;
    // otherwise only fresh containers without held built-ins can exclude the initial candidate.
    // The mutation census asks only which object the left-hand side selected, before its computed key runs.
    // eslint-disable-next-line max-statements -- direct, call and alias writes share one dominance proof
    containerSlotWriteDominatesUsage(
      keyPath,
      ownerNode,
      usagePath,
      usageNode,
      nameValue = null,
      collectPossibleWrites = null,
      mutationCensus = null,
    ) {
      // A source-only census query has no read scope or position to prove dominance in.
      if (!usagePath) return false;
      const index = mutationCensus?.containerSlotIndex ?? getContainerSlotIndex?.();
      const key = index?.owners.get(nodePositionKey(ownerNode) ?? ownerNode);
      if (!key) return false;
      const slots = mutationCensus?.writtenContainerSlots ?? getWrittenContainerSlots?.();
      // Single-level reads may recover exact effects from a wildcard call. Deeper reads need an exact store.
      if (!mutationCensus && slots && keyPath.length > 1
        && !recordedSlotDepths(index, slots).get(key)?.levels.has(keyPath.length)) return false;
      const slotKey = containerSlotKey(key, keyPath);
      const writes = index.writes?.get(slotKey);
      const values = slots?.get(slotKey);
      // A known call can be the write itself. Keep the census wildcard for all other readers;
      // only this dead-initializer proof may replace it with exact effects of a synchronous body.
      if (nameValue && !slots?.has(slotKey) && keyPath.length === 1 && slots?.has(`${ key }.*`)) {
        const census = ESCAPE_CENSUS.get(index.programNode);
        const escapes = index.escapes?.get(`${ key }.*`);
        const sources = heldContainers(ownerNode, usagePath);
        const binding = adapter.getBinding({ scope: usagePath?.scope, name: ownerNode.id?.name, path: usagePath });
        const owner = findNearestVarScopeOwner(usagePath);
        if (!census || !escapes?.length || escapes.some(escape => !escape?.call || escape.aliased)
          || !mutationCensus && slots.has(`${ slotKey }.*`)
          || sources.some(source => (source?.type !== 'ObjectExpression' && source?.type !== 'ArrayExpression')
            || literalHasUnnameableSlot(source))
          || (binding?.path?.node ?? binding?.node) !== ownerNode || binding.constantViolations?.length || !owner) return false;
        const calls = [];
        const slotMembers = new WeakMap();
        const possible = collectPossibleWrites && new Set();
        let replacement;
        for (const { call, argument } of escapes) {
          const bound = census.boundCalls.get(call);
          const invoked = CALL_CALLEES.get(index.programNode)?.get(call);
          // A user-defined bind can also write while creating the callable.
          const sites = bound && !invoked && !adapter.isMutatedStaticSlot('Function.prototype', 'bind')
            ? boundCallSites(call, usagePath, bound, census) : null;
          if (sites?.length === 0) continue;
          const pairing = bound?.pairing ?? censusCallPairing(call);
          const callee = bound?.callee ?? invoked;
          if (!callee || call.type === 'NewExpression' || spineHasOptionalHop(call)
            || pairing?.argsUnknown || pairing?.args?.some(arg => arg?.type === 'SpreadElement')
            || !provablyPrecedes(ownerNode, call)) return false;
          const paramIndex = pairing?.args?.findIndex(arg => peelToBareExpr(arg) === argument) ?? -1;
          if (paramIndex < 0) return false;
          const direct = parameterWrites(callee, paramIndex);
          let effects = direct ?? (possible && callbackWrites(callee, paramIndex, pairing.args, usagePath, census));
          if (bound && invoked && possible) {
            // The override receives bind's explicit this argument in its first parameter.
            const immediate = parameterWrites(invoked, paramIndex + 1);
            if (immediate?.length) effects = [...effects ?? [], ...immediate];
          }
          if (!effects?.length) return false;
          if (!direct) replacement = null;
          for (const source of sources) {
            if (effects.some(write => containerSlotValues(source, write.key, false, slotMembers).length !== 1)) return false;
          }
          const selected = effects.filter(write => write.key === keyPath[0]);
          if (!selected.length) return false;
          if (bound ? !sites : census.maySkipInvokedBody(call, pairing)) replacement = null;
          const invocations = sites ?? [call];
          const reachesRead = possible && !noReassignmentReachesUsage({
            reassignmentNodes: invocations,
            usagePath,
            usageNode,
            bindingScopeNode: binding.scope?.block ?? binding.scope?.path?.node,
            bindingAnchor: bindingLoopAnchor(binding),
            deferredWriteFollows: sites ? site => nodeRangeContains(site, usageNode ?? usagePath.node) : null,
          });
          for (const write of selected) {
            const writePath = pathOfNode(usagePath, write.node);
            const name = writePath && nameValue(installedWriteValue(write.node.right), writePath, adapter);
            if (reachesRead && name) possible.add(name);
            if (replacement === undefined) replacement = name;
            else if (replacement !== name) replacement = null;
          }
          calls.push(...invocations);
        }
        if (replacement && reassignmentDominatesUsage({
          reassignmentNodes: calls,
          usagePath,
          usageNode,
          adapter,
          climb: true,
        })) return replacement;
        // Even an unused bound writer leaves the initial value available to the reading closure.
        if (possible) collectPossibleWrites([...possible]);
        return false;
      }
      // Account for every recorded value and exclude wildcard writers that can restore
      // the old value; a write to an outer slot also invalidates the original inner identity.
      if (!writes?.length || writes.length !== values?.length) return false;
      const prefixes = slotPathPrefixes(key, keyPath);
      if (prefixes.some(prefix => {
        const wildcard = `${ prefix }.*`;
        // Replacing a member of the selected object does not replace the object itself.
        if (!slots.has(wildcard) || mutationCensus && prefix === slotKey) return false;
        // A later call cannot change which object an earlier member assignment selected.
        const binding = mutationCensus && adapter.getBinding({ scope: usagePath.scope, name: ownerNode.id?.name, path: usagePath });
        if (binding && containerEscapesFollowRead(index, wildcard, binding, usagePath, usageNode)) return false;
        // Passing the selected value to this very reader cannot restore its old identity.
        return nameValue || prefix !== slotKey || !index.escapes?.get(wildcard)
          ?.every(escape => !escape?.aliased && escape?.call === usagePath?.node && escape.argument === usageNode);
      })
        || prefixes.some((prefix, at) => at > 0 && at < keyPath.length && slots.has(prefix))) return false;
      // Only a pristine, unshadowed assign guarantees these stores. Duplicate or unknown
      // source keys cannot pair one recorded call with one installed value per slot.
      for (const write of writes) if (write.type !== 'AssignmentExpression') {
        const store = index.assignWrites?.get(write)?.store;
        if (!store || (store.namespace === 'Reflect' && !mutationCensus)
          || adapter.isMutatedStaticSlot(store.namespace, store.method)) return false;
      }
      let replacement = true;
      if (nameValue) {
        const answers = slotWriteNames(writes, slotKey, usagePath, nameValue, mutationCensus, index.assignWrites, keyPath.at(-1));
        replacement = answers.agreed;
        if (mutationCensus) {
          const binding = adapter.getBinding({ scope: usagePath.scope, name: ownerNode.id?.name, path: usagePath });
          const bindingScopeNode = binding?.scope?.block ?? binding?.scope?.path?.node;
          let reaching = writes;
          if (bindingScopeNode && !writesPastCeiling(writes)) {
            const owner = findNearestVarScopeOwner(usagePath);
            const read = { usagePath, usageNode, bindingScopeNode, bindingAnchor: bindingLoopAnchor(binding) };
            reaching = writes.filter(write => !noReassignmentReachesUsage({
              ...read,
              reassignmentNodes: [write],
              // A closed function cannot write the slot before its first reference. A key
              // can call it after the receiver of the same member write was already read.
              deferredWriteFollows(site) {
                const fn = findNearestVarScopeOwner(pathOfNode(usagePath, site));
                if (fn === owner || fn?.node.type !== 'FunctionDeclaration' || !fn.node.id) return false;
                const refs = collectBindingReferences?.(fn.parentPath, fn.node.id.name, { closed: true });
                return refs && !writesPastCeiling(refs) && noReassignmentReachesUsage({
                  ...read,
                  reassignmentNodes: refs.map(ref => ref.node),
                });
              },
            }));
            if (!replacement && reaching.length > 1 && reaching.every(write => !index.aliasedWrites.has(write))) {
              const dead = supersededWrites({
                writes: reaching,
                usagePath,
                usageNode,
                owner,
                adapter,
                bindingScopeNode,
                name: ownerNode.id?.name,
              });
              reaching = reaching.filter(write => !dead.has(write));
            }
          }
          // A later store cannot change the identity of an own literal value already passed to a writer.
          const init = unwrapRuntimeExpr(ownerNode.init);
          if (!reaching.length && (binding?.path?.node ?? binding?.node) === ownerNode && !binding.constantViolations?.length
            && keyPath.length === 1 && init?.type === 'ObjectExpression'
            && !literalHasUnnameableSlot(init)) {
            const [initial] = containerSlotValues(init, keyPath[0], true);
            if (initial?.type === 'ObjectExpression' || initial?.type === 'ArrayExpression') return NO_OTHER_MUTATION_OWNER;
          }
          const names = reaching === writes ? answers.all ??= new Set(answers.names.values())
            : new Set(reaching.map(write => answers.names.get(write)));
          collectPossibleWrites(names);
          // If all reaching owners were recorded, a dominating store can exclude the initializer even when they differ.
          if (names.size === 1) [replacement] = names;
          else replacement = names.size && !names.has(null) && NO_OTHER_MUTATION_OWNER;
        }
      }
      if (!replacement) return false;
      if (!nameValue && values.some(value => (value?.type !== 'ObjectExpression' && value?.type !== 'ArrayExpression')
          || literalHasUnnameableSlot(value)
          || containerSlotNodes(value).some(slot => !isQuietLiteralOperand(slot)
            && !FUNCTION_LIKE_NODE_TYPES.has(unwrapRuntimeExpr(slot)?.type)))) return false;
      // Re-reading an own data path reaches the same inner container. An accessor, spread
      // or held value does not prove that identity, even when no explicit write was recorded.
      const containers = CLASS_NODE_TYPES.has(ownerNode.type) ? [ownerNode] : heldContainers(ownerNode, usagePath);
      for (let source of containers) {
        for (const part of keyPath.slice(0, -1)) {
          if (literalHasUnnameableSlot(source)) return false;
          const held = containerSlotValues(source, part, true);
          source = held.length === 1 ? unwrapRuntimeExpr(held[0]) : null;
          if (source?.type !== 'ObjectExpression' && source?.type !== 'ArrayExpression') return false;
        }
        // Discarding the old candidate requires an own data property: a setter can ignore
        // the write, and a getter can return anything.
        if ((nameValue || method === 'usage-pure' || writes.some(write => write.type === 'CallExpression'))
          && (!CENSUS_CONTAINER_TYPES.has(source?.type) || literalHasUnnameableSlot(source)
          || CLASS_NODE_TYPES.has(source.type) && !classStaticCallSlot(source, keyPath.at(-1))
          || containerSlotValues(source, keyPath.at(-1), true).length !== 1)) return false;
      }
      // Alias expansion names POSSIBLE targets. A dead initializer needs the value captured
      // at this exact write, before any later alias reassignment, and a source that stayed put.
      // Reuse the scoped flow gates and own literal-slot lookup. Every member before the
      // written leaf must remain untouched, including the slots of wrappers holding aliases.
      // the verdict reads the write, the slot and the owner of the reads, never one read itself - so
      // every read of the slot in that owner shares it, and N reads of N aliased writes cost N verdicts
      const owner = findNearestVarScopeOwner(usagePath);
      let bySlot = owner && definiteAliasedWrites.get(owner.node);
      if (owner && !bySlot) definiteAliasedWrites.set(owner.node, bySlot = new Map());
      let verdicts = bySlot?.get(slotKey);
      if (bySlot && !verdicts) bySlot.set(slotKey, verdicts = new WeakMap());
      const definiteWrites = writes.filter(write => {
        if (!index.aliasedWrites.has(write)) return true;
        if (!verdicts) return false;
        if (!verdicts.has(write)) verdicts.set(write, aliasedWriteIsDefinite(write));
        return verdicts.get(write);
      });
      function aliasedWriteIsDefinite(write) {
        const assign = index.assignWrites?.get(write);
        const writePath = assign ? pathOfNode(usagePath, write) : ownerWritePathIndex(owner).get(write);
        const left = unwrapRuntimeExpr(write.left);
        let receiver = unwrapRuntimeExpr(assign ? assign.target : left?.object);
        if (!writePath || !receiver) return false;
        let receiverKeys = [];
        let { scope } = writePath;
        let path = writePath;
        for (let depth = 0; receiver && depth < ALIAS_CHAIN_DEPTH; depth++) {
          const chain = memberChainKeys(receiver);
          if (chain.keys.includes(null)) return false;
          receiver = chain.root;
          receiverKeys = [...chain.keys, ...receiverKeys];
          if (receiver?.type === 'ObjectExpression' || receiver?.type === 'ArrayExpression') {
            if (!receiverKeys.length || literalHasUnnameableSlot(receiver)) return false;
            const held = containerSlotValues(receiver, receiverKeys.shift());
            receiver = held.length === 1 ? installedWriteValue(held[0]) : null;
            continue;
          }
          if (receiver?.type !== 'Identifier') return false;
          const binding = adapter.getBinding({ scope, name: receiver.name, path });
          const declaration = binding?.path?.node ?? binding?.node;
          if (!declaration || declaration.type !== 'VariableDeclarator') return false;
          if (receiverKeys.length && adapter.isWrittenContainerSlot(receiver.name, receiverKeys, declaration)) return false;
          if (declaration === ownerNode) return !binding.constantViolations?.length
            && receiverKeys.length === keyPath.length - 1 && receiverKeys.every((part, at) => part === keyPath[at]);
          if (!varInitDominatesUsage({ declaratorNode: declaration, kind: binding.kind, usagePath: path })
            || !noReassignmentReachesUsage({
              reassignmentNodes: binding.constantViolations?.map(site => site.node ?? site),
              usagePath: path,
              bindingScopeNode: binding.scope?.path?.node,
              bindingAnchor: declaration,
            })) return false;
          // ... and an alias holding an open selection may hold either container: the write is definite for none
          const held = heldContainers(declaration, path);
          receiver = held.length === 1 ? held[0] : null;
          scope = aliasDeclScope(binding, scope);
          path = bindingDeclarationPath(binding);
          if (!path) return false;
        }
        return false;
      }
      return reassignmentDominatesUsage({
        reassignmentNodes: definiteWrites,
        beforeNode: usageNode ?? usagePath?.node,
        usagePath,
        usageNode,
        adapter,
        climb: !!nameValue,
      }) && replacement;
    },
    // First prefix whose original value a recorded write has replaced at the read.
    firstReplacedSlot(keyPath, ownerNode, usagePath, usageNode) {
      const index = getContainerSlotIndex?.();
      const root = index?.owners.get(nodePositionKey(ownerNode) ?? ownerNode);
      if (!root || !index.writes?.size || !usagePath) return -1;
      const slots = getWrittenContainerSlots?.();
      if (!slots || slots.has(`${ root }.*`)) return -1;
      const depths = recordedSlotDepths(index, slots).get(root)?.ordered;
      if (depths) for (const depth of depths) {
        if (depth > keyPath.length) break;
        const path = keyPath.slice(0, depth);
        const key = containerSlotKey(root, path);
        if (index.writes.has(key) && adapter.containerSlotWriteDominatesUsage(path, ownerNode, usagePath, usageNode)) return depth - 1;
      }
      return -1;
    },
    // At consecutive unrecorded depths only the same inherited wildcard values can reach a read.
    // Stop before any recorded level: it can introduce a different value or end an exact write.
    writtenSlotValueRun(object, ownerNode, depth, limit) {
      const keys = containerKeys(object, ownerNode);
      const index = keys.length === 1 && getContainerSlotIndex?.();
      const slots = index && getWrittenContainerSlots?.();
      const depths = slots && recordedSlotDepths(index, slots).get(keys[0])?.ordered;
      if (!depths) return 0;
      for (const next of depths) {
        if (next === depth) return 0;
        if (next > depth) return Math.min(limit, next - depth - 1);
      }
      return limit;
    },
    // the KNOWN written value nodes reaching a slot (`recordedSlotWriteValues`)
    writtenContainerSlotValues(object, keyPath, ownerNode = null) {
      const slots = getWrittenContainerSlots?.();
      if (!slots?.size) return [];
      const index = getContainerSlotIndex?.();
      return recordedSlotWriteValues(slots, containerKeys(object, ownerNode), keyPath, index && recordedSlotDepths(index, slots));
    },
    // Typing must distrust patched return types in every mode, independently of pure injection policy.
    isMutatedStaticSlot(object, key, read = null) {
      // usage-pure drives the scoped pre-pass, so the COMPLETE set answers there - a `read` that runs
      // before every write of the pair, and a pair no write of which ever runs, excepted
      // (`isMutatedStatic`). every other method pays no scoped walk and reads the cheap census
      // instead: its roots are a SUPERSET of what the scoped pass could attribute, and they owe
      // the reader the SAME three readings `isMutatedStaticPair` gives - the namespace whose member was replaced, the
      // namespace whose own global SLOT was replaced, and, where the reader itself names the
      // global object, the KEY that write landed on (`globalThis.atob = patch`)
      const roots = getMutationRoots();
      if (read?.inheritedGetter && roots?.exposedPrototypes?.has(object)) return true;
      if (method === 'usage-pure') {
        // Neither a dynamic key nor a possible parameter write replaces every named global.
        if (object === 'globalThis' && key === MUTATED_MEMBERS_UNKNOWN) {
          const set = getMutatedStatics();
          // A possible install can also be the only source of the selected method.
          return UNCOUNTED_WRITES.has(set) || POSSIBLE_STATIC_INSTALLS.has(set)
            // Patched mutators can hide stores through their targets.
            || Boolean(set?.size) && (OBJECT_MUTATORS.values().some(name => set.has(mutatedStaticKey('Object', name)))
              || REFLECT_MUTATORS.values().some(name => set.has(mutatedStaticKey('Reflect', name)))
              || set.has(mutatedStaticKey('globalThis', 'Object')) || set.has(mutatedStaticKey('globalThis', 'Reflect'))
              || set.has(mutatedStaticKey('Object', MUTATED_MEMBERS_UNKNOWN))
              || set.has(mutatedStaticKey('Reflect', MUTATED_MEMBERS_UNKNOWN)))
            || adapter.hasDynamicRealmWrite(read?.path);
        }
        const mutated = adapter.isMutatedStatic(object, key, read);
        if (!mutated || !read?.typeGuard) return mutated;
        const mutatedSet = getMutatedStatics();
        const inherited = inheritedStaticOwner(object, key);
        if (mutatedSet?.has(mutatedStaticKey(object, key))
          || inherited && mutatedSet?.has(mutatedStaticKey(inherited, key))
          || !isCanonicalGlobalObject(object) && mutatedSet?.has(mutatedStaticKey('globalThis', object))) return true;
        const sites = MUTATION_WRITE_SITES.get(mutatedSet);
        const wildcard = mutatedStaticKey(object, MUTATED_MEMBERS_UNKNOWN);
        if (mutatedSet?.has(wildcard) && !recordedWriteSites(sites?.get(wildcard), null)?.live) return true;
        const inheritedWildcard = inherited && mutatedStaticKey(inherited, MUTATED_MEMBERS_UNKNOWN);
        if (inheritedWildcard && mutatedSet?.has(inheritedWildcard)
          && !recordedWriteSites(sites?.get(inheritedWildcard), null)?.live) return true;
      }
      if (!roots) return false;
      if (read?.typeGuard && roots.guardWrites !== undefined) {
        const writes = roots.guardWrites;
        const inherited = inheritedStaticOwner(object, key);
        if (roots.globalSlots.has(object) || inherited && roots.globalSlots.has(inherited)
          || isCanonicalGlobalObject(object) && roots.globalSlots.has(key)) return true;
        if (!writes) return false;
        for (const slot of [key, object, null]) {
          const sites = writes.get(slot);
          if (writesGuard(sites, slot, roots, read, object, key)) return true;
          if (sites && roots.globalSlots.size) for (const owner of roots.globalSlots) if (sites.has(owner)) return true;
        }
        return false;
      }
      // An opaque write to another named property leaves unrelated static and global slots intact.
      const inherited = inheritedStaticOwner(object, key);
      const open = roots.open && (!roots.openKeys || roots.openKeys.has(null) || roots.openKeys.has('__proto__')
        || roots.openKeys.has('prototype') || roots.openKeys.has(key) || roots.openKeys.has(object)
        || Boolean(inherited && roots.openKeys.has(inherited)));
      return open || roots.names.has(object) && (!read?.inheritedGetter || !object.endsWith('.prototype')
        || !roots.prototypeKeys || key === MUTATED_STATIC_PINNED || roots.prototypeKeys.has(key))
        || (!isCanonicalGlobalObject(object) && roots.globalSlots.has(object))
        || (POSSIBLE_GLOBAL_OBJECTS.has(object) && roots.globalSlots.has(key))
        || (roots.names.size > 0 && roots.names.has(inheritedStaticOwner(object, key)));
    },
    // the scoped set itself, for the ONE consumer that needs more than a yes/no about a pair: the
    // array-iterator close a retained capture may move, which asks whether any `Array.prototype` or
    // `Object.prototype` member was replaced
    get mutatedStatics() { return getMutatedStatics(); },
    // user-resolved package prefixes (`pkg` + `additionalPackages`) for symbol-import /
    // proxy-import detection. plugin-supplied, NOT injector-published: the plugin knows the
    // resolved array before ANY injector exists, and the mutation pre-pass runs in exactly
    // that window (injector-only sourcing left the pre-pass packages-blind there)
    get packages() { return getPackages(); },
  };
  const descriptors = Object.getOwnPropertyDescriptors(buildHostMembers(adapter));
  // Reuse binding presence and metadata only while the question keeps the tree and registry
  // unchanged. Scope, use and read anchors distinguish shadows and definition-time slots;
  // derived adapters keep their own answers. Re-entrant asks stay live.
  // Share the context prefix; the host function keeps the two answers separate.
  for (const name of ['hasBinding', 'getBinding']) {
    const lookup = descriptors[name]?.value;
    if (lookup) descriptors[name].value = function (ask) {
      const table = canonAnswerTable(this, [ask.scope, ask.name, ask.path ?? null, ask.read ?? null]);
      if (table?.has(lookup)) return table.get(lookup);
      const cuts = cycleGuardCuts();
      const value = lookup.call(this, ask);
      if (cycleGuardCuts() === cuts) table?.set(lookup, value);
      return value;
    };
  }
  return Object.defineProperties(adapter, descriptors);
}

// --- slot-DEOPT model (usage-pure) ---
// a file that writes the SLOT of a global name in ANY form (`X = Y`, `X ||= Y`, `X++`,
// `[X] = arr`, `for (X of ...)`, `globalThis.X = Y`, `delete globalThis.X`) makes every
// read of that name flow-dependent - a question a file-wide static set cannot answer.
// usage-pure substitutes only what it is CERTAIN about, so the whole name DEOPTS: reads,
// writes and probes stay verbatim on the live binding and the runtime serves exactly what
// the user's code left there (native-faithful, bail-safe under-polyfill on old engines).
// identity self-copies (`({ X } = globalThis)`, `X = globalThis.X`) are value no-ops and do
// NOT trigger the deopt - they keep the pristine flatten. member-STATIC mutations
// (`Iterator.from = patch`) are NOT slot writes: the static canon (suppression + eager
// enrichment + one routed constructor) is untouched. the emitters consult
// `isMutatedGlobalSlot` at their global-identifier usage callbacks and emit a debug note.

// the inverse of `mutatedStaticKey`, and the two must stay readable as a pair. a recorded key is
// `<object>.<key>`, and BOTH halves may carry a dot of their own: the object as
// a `<Ctor>.prototype` placement, the key as a folded well-known symbol (`Symbol.iterator`). so the
// split is by the placement separator first and by the FIRST dot otherwise - taking the last one
// read `String.prototype.Symbol.iterator` as an object named `String.prototype.Symbol`, which
// resolves to nothing and lost the pin the enrichment exists to place
function splitMutatedKey(mutatedKey) {
  const proto = mutatedKey.indexOf('.prototype.');
  if (proto !== -1) {
    return { object: mutatedKey.slice(0, proto), key: mutatedKey.slice(proto + '.prototype.'.length), placement: 'prototype' };
  }
  const dot = mutatedKey.indexOf('.');
  return { object: mutatedKey.slice(0, dot), key: mutatedKey.slice(dot + 1), placement: 'static' };
}

// --- mutated-key enrichment (shared by both plugins) ---
// imports each mutated key's own PURE entry up front, so core-js initializes from the
// PRISTINE built-in before the patch statement runs:
// - a STATIC key (`Iterator.from = patch`) gets its entry when the constructor itself
//   ROUTES (the same `kind: 'global'` resolution the identifier machinery uses) - the
//   method then exists on the ponyfill (polyfill-then-patch) and a native-staying receiver
//   (Array on ie11 targets) skips the dead weight. instance-kind fallbacks are NOT statics
//   (the key lives on the prototype) and are skipped
// - an INSTANCE key (`String.prototype.at = patch`) gets its instance entry with NO
//   ctor-routing gate: the point is initialization ORDER - core-js caches its own
//   implementation and never adopts the third-party patch, so dispatch helpers keep
//   serving the core-js polyfill in every file of the bundle
export function enrichMutatedStatics({ mutatedStatics, resolvePure, injectPureImport }) {
  if (mutatedStatics) for (const mutatedKey of mutatedStatics) {
    const { object: ctorName, key, placement } = splitMutatedKey(mutatedKey);
    if (placement === 'prototype') {
      const pure = resolvePure({ kind: 'property', object: ctorName, key, placement: 'prototype' });
      if (pure) injectPureImport(pure.entry, pure.hintName);
      continue;
    }
    // a PROXY-GLOBAL host names a global SLOT (`window.Promise = Shim`, bare `Promise = Shim`):
    // the whole name is DEOPTED (see the slot-deopt model above) - only a read ahead of every write
    // is substituted, and it brings its own import, so there is no ponyfill to pin; skip without enrichment
    if (POSSIBLE_GLOBAL_OBJECTS.has(ctorName)) continue;
    if (!resolvePure({ kind: 'global', name: ctorName })) continue;
    // an UNREADABLE key names no member, so there is none to pin here - the ctor's own claim
    // resolves to the NAMESPACE entry instead, which carries the statics with it
    if (key === MUTATED_MEMBERS_UNKNOWN) continue;
    // the STATIC needs no pin of its own: the name is marked whole above, so the ctor reference
    // already resolves to the namespace entry that carries the member - and that binding is one
    // the emit READS, which a pinning import of the member's own entry never was
  }
}

// --- Stage 3: canonical receiver resolution ---

// composite value expressions fan out to every POSSIBLE runtime value before the canons see
// them (a sequence flows its tail, a ternary / logical / chain-assign flows both / the RHS) -
// this is expression-shape fan-out only; all NAME resolution stays in the canons
// the budget guards an EXPONENTIAL fan (ternary and logical each branch two ways per level), which
// is why it is small and stays there; past it the list is truncated with no signal, and what that
// costs is in the provider's accepted boundaries
function valueFanLeaves(node, leaves, depth = 0) {
  const value = unwrapRuntimeExpr(node);
  if (!value || depth > 16) return leaves;
  switch (value.type) {
    case 'SequenceExpression':
      if (value.expressions.length) valueFanLeaves(value.expressions.at(-1), leaves, depth + 1);
      break;
    case 'ConditionalExpression':
      valueFanLeaves(value.consequent, leaves, depth + 1);
      valueFanLeaves(value.alternate, leaves, depth + 1);
      break;
    case 'LogicalExpression':
      valueFanLeaves(value.left, leaves, depth + 1);
      valueFanLeaves(value.right, leaves, depth + 1);
      break;
    case 'AssignmentExpression':
      if (value.operator === '&&=' || isLogicalInstallOp(value.operator)) valueFanLeaves(value.left, leaves, depth + 1);
      valueFanLeaves(value.right, leaves, depth + 1);
      break;
    default:
      leaves.push(value);
  }
  return leaves;
}

// the namespace a chain names when its ROOT is a lowered proxy-entry binding: the require-bound one
// is the global object itself, the interop wrapper becomes it after the `.default` hop. every hop
// between must stay on the global-object surface, and the LAST key is the namespace written to
function loweredProxyGlobalNamespace(parts, { scope, adapter, path }) {
  if (!parts?.keys?.length || parts.rootNode.type !== 'Identifier') return null;
  let { keys } = parts;
  if (!requireBoundProxyGlobalName({ node: parts.rootNode, scope, adapter, path })) {
    if (keys[0] !== 'default'
      || !interopDefaultProxyName({ objectNode: parts.rootNode, scope, adapter, path })) return null;
    keys = keys.slice(1);
  }
  if (!keys.length) return null;
  return keys.slice(0, -1).every(key => POSSIBLE_GLOBAL_OBJECTS.has(key)) ? keys.at(-1) : null;
}

// member chain -> { rootNode, keys } when every hop key resolves to a static name (const-aliased
// hops follow the read-side canon); an unreadable hop keeps walking to the root but nulls `keys`
// (the reached value is unknowable - callers deopt the ROOT whole). the root node is returned
// WHATEVER its type - a name-resolving caller filters to Identifier, while a value-fan caller
// fans a ternary / logical chain root (`(c ? globalThis : self).Array`) the single-Identifier
// form could not represent
function memberChainParts(node, ctx) {
  let keys = [];
  let root = node;
  while (root && (root.type === 'MemberExpression' || root.type === 'OptionalMemberExpression')) {
    const key = mutationKeyName(root.property, root.computed, ctx);
    if (typeof key !== 'string') keys = null;
    else keys?.unshift(key);
    root = peelSequenceTail(unwrapRuntimeExpr(root.object), { step: unwrapRuntimeExpr });
  }
  return root ? { rootNode: root, keys } : null;
}

// `memberChainParts` walks a chain hop by hop with a binding-aware key resolution on every one,
// and the same leaf is asked twice on every declined name - by the name resolver, then by the
// chain-root fan behind it. scope and path are fixed for one site, so one memo answers both
function chainPartsOf(node, ctx) {
  if (!ctx.chainParts) return memberChainParts(node, ctx);
  if (!ctx.chainParts.has(node)) ctx.chainParts.set(node, memberChainParts(node, ctx));
  return ctx.chainParts.get(node);
}

// No further builtin owner: a fresh local literal, or a union whose possible owners were recorded separately.
const NO_OTHER_MUTATION_OWNER = Symbol('no other mutation owner');

function writtenMutationOwner(value, path, adapter) {
  const ctx = { scope: path.scope, adapter, path };
  const literal = followConstLiteralAlias(value, ctx);
  return literal?.type === 'ObjectExpression' || literal?.type === 'ArrayExpression'
    ? NO_OTHER_MUTATION_OWNER : resolveObjectName({ objectNode: value, ...ctx });
}

function resolveLeafName(leaf, ctx) {
  const { scope, adapter, path } = ctx;
  // Like the read-side resolver, classify `this` in the scope where the value was captured.
  if (leaf.type === 'ThisExpression') {
    return isTopLevelThisContext(ctx.thisPath ?? path) ? 'globalThis' : null;
  }
  const direct = resolveObjectName({ objectNode: leaf, scope, adapter, path });
  if (direct) return direct;
  if (leaf.type === 'MemberExpression' || leaf.type === 'OptionalMemberExpression') {
    const parts = chainPartsOf(leaf, ctx);
    // name resolution needs fully readable hops; unreadable ones deopt via the caller's fan
    if (!parts?.keys) return null;
    if (parts.rootNode.type !== 'Identifier') {
      // top-level `this` roots a PROTOTYPE chain as the global proxy (`this.String.prototype.x
      // = patch` names `String.prototype`, proxy hops allowed); non-prototype `this` chains
      // and other value-fan roots are the chain-root-alias caller's job
      if (parts.rootNode.type === 'ThisExpression' && parts.keys.at(-1) === 'prototype'
        && parts.keys.length >= 2
        && parts.keys.slice(0, -2).every(key => POSSIBLE_GLOBAL_OBJECTS.has(key))
        && isTopLevelThisContext(ctx.thisPath ?? path)) {
        return `${ parts.keys.at(-2) }.prototype`;
      }
      return null;
    }
    // `Ctor.prototype.key = patch` is an INSTANCE mutation, recorded as `Ctor.prototype.key`:
    // the enrichment imports the key's instance entry UP FRONT, so core-js initializes from
    // the PRISTINE prototype (caching its own implementation) before the third-party patch
    // statement runs. A primitive call in the same file can select the explicitly patched method
    // at runtime. Proxy-global chains name the same prototype through the global object.
    if (parts.keys.at(-1) === 'prototype') {
      if (parts.keys.length === 1) {
        // the binding-less fallback passes the same name admission every direct spelling gets
        // (`isStaticPlacement`) - a free lowercase root is no global, and recording
        // `<lowercase>.prototype` minted a deopt key no read-side canon ever asks for.
        // it is NOT a redundant repeat of the resolver above, and the one case where the two
        // differ is the reason it stays: over a name whose SLOT this file overwrote the read canon
        // declines (that name no longer stands for the pristine global), while the WRITE side owes
        // the opposite bias - a key it fails to record is a deopt that never fires, so the patch
        // loses to the polyfill. read asks "is this still the global", write asks "what does this
        // taint", and only the first is a pristine question
        const root = resolveObjectName({ objectNode: parts.rootNode, scope, adapter, path })
          ?? (!adapter.hasBinding({ scope, name: parts.rootNode.name, path }) && isStaticPlacement(parts.rootNode.name)
            ? parts.rootNode.name : null);
        if (root) return `${ root }.prototype`;
      } else if (parts.keys.slice(0, -2).every(key => POSSIBLE_GLOBAL_OBJECTS.has(key))
        && POSSIBLE_GLOBAL_OBJECTS.has(resolveObjectName({ objectNode: parts.rootNode, scope, adapter, path }))) {
        // the ROOT is asked through the value canon, not by its spelling: an alias of the realm
        // (`const g = globalThis; g.String.prototype.at = patch`) and a proxy-entry import root
        // the same chain, and reading the bare name alone recorded neither
        return `${ parts.keys.at(-2) }.prototype`;
      }
    }
    // a proxy entry reached through MODULE LOWERING roots the chain at the global object: a bare CJS
    // require binds it directly, an interop wrapper hangs it on `.default`. resolved here, on the
    // write path, rather than in the shared proxy-root walk - reads use that walk too, and widening
    // it makes a disable-directive leaf read the ponyfill's namespace instead of the native one
    const lowered = loweredProxyGlobalNamespace(parts, { scope, adapter, path });
    if (lowered) return lowered;
    // Attribute a write through a slot to the value it holds when the member is selected.
    // Use the completed source census here, even while this pass is still collecting patches.
    if (ctx.census?.writtenContainerSlots?.size) {
      const binding = adapter.getBinding({ scope, name: parts.rootNode.name, path });
      const declaration = binding?.path?.node ?? binding?.node;
      const owner = unwrapRuntimeExpr(declaration?.init)?.type === 'Identifier'
        ? namedContainerOwner(parts.rootNode, ctx)?.ownerNode : declaration;
      const replacement = owner && adapter.containerSlotWriteDominatesUsage(
        parts.keys,
        owner,
        path,
        leaf,
        writtenMutationOwner,
        values => { for (const value of values) if (value) ctx.names.add(value); },
        ctx.census,
      );
      if (replacement) return replacement;
    }
    // static-container chains (`NS.M` over `const NS = { M: Map }` / class statics): the
    // destructure receiver canon walks the same literal hops
    const candidates = [];
    const owner = walkStaticReceiverChain({
      receiverNode: parts.rootNode,
      walkPath: parts.keys,
      scope,
      adapter,
      path,
      ignoreWrittenSlots: true,
      selectionSink: candidates,
    });
    if (candidates.length) {
      ctx.names.add(NO_OTHER_MUTATION_OWNER);
      for (const name of candidates) ctx.names.add(name);
    }
    return owner;
  }
  return null;
}

// Rest copies the slots, not the objects they hold. Only a write through a copied
// slot can patch its original value; replacing the slot itself touches the copy.
function copiedSlotMutationNames(name, [key, ...tail], { scope, adapter, path }) {
  const binding = adapter.getBinding({ scope, name, path });
  const declaration = binding?.node;
  if (declaration?.type !== 'VariableDeclarator') return [];
  const names = new Set();
  function collectRestConstructors(pattern, source, anchor) {
    if (!isDestructurePattern(pattern) || !source) return;
    const restValues = [];
    const sourceScope = anchor?.scope ?? scope;
    patternReceiverSlotNodes(pattern, source, name, { adapter, scope: sourceScope, path: anchor, restValues });
    for (const { pattern: level, rhs, from } of restValues) {
      const props = level.properties ?? level.elements;
      if (props.at(-1)?.argument?.name !== name) continue;
      let value;
      if (level.type === 'ArrayPattern') {
        const index = canonicalArrayIndex(key);
        if (index !== null) value = arrayLiteralSlotValue(rhs, String(index + from));
      } else if (rhs.type === 'ObjectExpression' && props.every(prop => foldedPropertyKeyName(prop) !== key)) {
        value = objectPropertyReadValue(findObjectKeyBeforeSpread(rhs.properties, prop => foldedPropertyKeyName(prop) === key, key));
      }
      if (value) {
        const ctor = walkStaticReceiverChain({ receiverNode: value, walkPath: tail, scope: sourceScope, adapter, path: anchor });
        if (ctor) names.add(ctor);
      }
    }
  }
  const anchor = binding.declarationPath ?? path;
  collectRestConstructors(declaration.id, declaration.init, anchor);
  const loop = anchor?.parentPath?.parentPath?.node;
  if (!declaration.init && loop?.type === 'ForOfStatement' && loop.left === anchor.parentPath.node) {
    const elements = forOfIterableElements(loop, adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic);
    if (elements) for (const element of elements) collectRestConstructors(declaration.id, element, anchor);
  }
  const violations = binding.constantViolations;
  if (violations) for (const write of violations) {
    const node = write.node ?? write;
    if (node.type === 'AssignmentExpression' && node.operator === '=') {
      collectRestConstructors(node.left, node.right, write.node ? write : path);
    }
  }
  if (!names.size || binding.constantViolations?.length) return names;
  const writes = [];
  const references = adapter.collectBindingReferences?.(path, name);
  if (references) for (const ref of references) {
    const object = climbTransparentWrapperPath(ref);
    const member = object.parentPath;
    if (!isMemberAccessNode(member?.node) || member.node.object !== object.node || memberKeyName(member.node) !== key) continue;
    const target = climbTransparentWrapperPath(member);
    const write = target.parent;
    if (write?.type === 'AssignmentExpression' && write.left === target.node && write.operator === '=') writes.push(write);
  }
  return writes.length && reassignmentDominatesUsage({ reassignmentNodes: writes, usagePath: path, adapter }) ? [] : names;
}

// canonical names for one mutation receiver, following the read-side canons. over-records by
// design: every REACHABLE value of a (re)assigned alias is poisoned - the safe direction.
// `receiverDeopts` carries chain ROOT names whose reached value is unknowable (an unreadable
// hop - `Array[k].x = v` could have patched anything under Array); the handler deopts them
// whole. Each alias leaf carries the scope of its initializer or reassignment in `thisPath`.
function resolveMutationSite({
  programNode,
  mutated,
  targetNode: wrappedTarget,
  scope: siteScope,
  adapter: siteAdapter,
  path: sitePath,
  resolveStaticKey = null,
  pastCeilingFans = new WeakMap(),
  restCopies,
  census,
}) {
  const names = new Set();
  const receiverDeopts = new Set();
  let selectedAlias = false;
  let hasUnknownOwners = false;
  let possible;
  const aliases = CTOR_ALIAS_INITS.get(programNode);
  const seenBindings = new Set();
  const chainParts = new WeakMap();
  const siteCtx = { scope: siteScope, adapter: siteAdapter, path: sitePath, chainParts, resolveStaticKey, census, names };
  // An alias or a pattern can hide the parameter that received the realm. Count this
  // only as uncertainty for destructuring, never as a definite method replacement.
  function checkRealmSource(node, name = null) {
    if (!node || (name !== null && !isKnownGlobalName(name)) || UNCOUNTED_WRITES.has(mutated)) return;
    const facts = ALIAS_SCOPE_FACTS.get(aliases);
    if (!facts) return;
    const found = queryRootValues(aliases, node, facts.realmRoots, 'possibleRealm', (value, result) => {
      if (POSSIBLE_GLOBAL_OBJECTS.has(realmGlobalName(programNode, value))
        || possibleRealmSource(programNode, value, facts.pureEntryOf)?.realm) result.set(true, true);
    });
    if (found.size) UNCOUNTED_WRITES.add(mutated);
  }
  // a PARAMETER has no declarator to fan, and BOTH value-resolution entry points owe the same
  // answer about it - the one asking about the binding itself, and the one asking about a chain
  // ROOTED at it: the default its function spells (`paramDefaultValues`)
  function bindingParamValues(identNode, binding, ctx = siteCtx) {
    const { scope, adapter, path } = ctx;
    return binding.kind === 'param' ? paramDefaultValues({ identNode, binding, ctx: { scope, adapter, path, resolveKey } }) : [];
  }
  // the leaves (`valueFanLeaves`) of what the writes of `binding`, bound as `name`, install - every write counted:
  // the census over-records. a value read off the binding itself (`node = node.prev`, `readsOffBindingItself`) names
  // a global only through a slot of another of its values, while fanning it reads the binding again - per such write
  // and site, and per value of the binding through the chain-root fan below. past the write ceiling
  // (`writesPastCeiling`) a fan per site would walk every write at each site, so the writes are fanned once per
  // binding. Sibling blocks can share an unbound global name but can also declare distinct locals.
  function writtenValueLeaves(binding, name, ctx = siteCtx) {
    if (!binding.constantViolations?.length) return [];
    const everyWrite = writesPastCeiling(binding.constantViolations);
    const key = binding.node ?? binding;
    if (everyWrite && pastCeilingFans.has(key)) return pastCeilingFans.get(key);
    const anchor = everyWrite && binding.declarationPath || ctx.path;
    const values = reassignmentValueNodes({
      binding,
      usagePath: anchor,
      name,
      ctx: { ...ctx, path: anchor, scope: anchor?.scope ?? ctx.scope, resolveKey },
      countDeadWrites: true,
      everyWrite,
    });
    const answer = [];
    const spellings = everyWrite && new Map();
    for (const value of values) {
      if (readsOffBindingItself(value, name)) continue;
      for (const node of valueFanLeaves(value, [])) {
        if (everyWrite && standsForNoGlobal(node)) continue;
        const path = pathOfNode(anchor, node) ?? anchor;
        if (spellings && seenWrittenLeaf(spellings, node, path)) continue;
        answer.push({ node, thisPath: path });
      }
    }
    if (everyWrite) pastCeilingFans.set(key, answer);
    return answer;
  }
  // Merge equal static paths only when the root has the same meaning at both writes.
  function seenWrittenLeaf(spellings, leaf, path) {
    const { root, keys } = memberChainKeys(leaf);
    if (keys.includes(null)) return false;
    let owner;
    if (root?.type === 'ThisExpression') owner = isTopLevelThisContext(path);
    else if (root?.type === 'Identifier') {
      const lookup = { scope: path?.scope, name: root.name, path, read: root };
      const binding = siteAdapter.getBinding(lookup);
      if (binding?.constantViolations?.length) return false;
      owner = binding?.node ?? binding?.path?.node ?? (siteAdapter.hasBinding(lookup) ? path?.scope : null);
    } else return false;
    let seen = spellings.get(owner);
    if (!seen) spellings.set(owner, seen = new Set());
    const spelling = JSON.stringify([root.name, ...keys]);
    if (seen.has(spelling)) return true;
    seen.add(spelling);
    return false;
  }
  // the values a CALL RESULT stands for, through the shared inline canon: the argument an identity
  // callee hands back (any parameter position, an inline-array spread expanded, a tagged template's
  // expressions paired like arguments, a receiver invoker's list), or a parameter-independent
  // body return - a write through the result patches THAT object (`pick(1, Array).from = patched`).
  // analysis only: the emitted call retains its original arguments and effects
  function callResultValues(callNode, ctx = siteCtx) {
    const { scope, adapter, path } = ctx;
    const inlined = inlineCallReturnExpression(
      { node: callNode, readNode: callNode, seen: new Set(), ctx: { scope, adapter, path } },
      { rejectConditional: true, allowMutatingForwarder: true, allowUninitializedCallee: true },
    );
    return inlined ? [inlined] : [];
  }
  // ... and the argument a callee returns INSIDE a container it builds (`box(x) { return [x] }`, then
  // `box(Array)[0].from = patched`): the slot the chain reads off the result holds a parameter, and
  // the value there is the call's argument at that parameter's position
  function callYieldedSlotValues(callNode, keys, ctx = siteCtx) {
    const { scope, adapter, path } = ctx;
    const yielded = callYieldedContainer(
      { node: callNode, readNode: callNode, seen: new Set(), ctx: { scope, adapter, path } },
      { rejectConditional: true, allowUninitializedCallee: true },
    );
    const values = [];
    if (yielded?.argsUnknown) return values;
    const slots = yielded?.slots;
    if (slots) for (const [keyPath, index] of slots) {
      if (keyPath.length !== keys.length || keyPath.some((key, at) => String(key) !== String(keys[at]))) continue;
      const argument = resolveCallArgument(yielded.args, index, adapter.isMutatedStaticSlot ?? adapter.isMutatedStatic);
      if (argument) values.push(argument);
    }
    return values;
  }
  function visitAliasValues(valueNode, depth, thisPath = null, ctx = siteCtx) {
    if (valueNode) visitAliasLeaves(valueFanLeaves(valueNode, []), depth, thisPath, ctx);
  }
  function visitAliasLeaves(leaves, depth, thisPath = null, ctx = siteCtx) {
    if (depth > 8) return;
    selectedAlias ||= leaves.length > 1;
    for (const leaf of leaves) {
      const name = resolveLeafName(leaf, { ...ctx, thisPath });
      if (name) names.add(name);
      if (leaf.type === 'Identifier') visitBinding(leaf, depth + 1, ctx);
      // an alias bound to a chain root off a reassigned proxy holder (`let h; h = globalThis;
      // const alias = h.Array`) resolves no leaf name - fan its chain root like the target loop
      else if (!name && (leaf.type === 'MemberExpression' || leaf.type === 'OptionalMemberExpression')) {
        visitChainRootAlias(leaf, thisPath, ctx);
      // ... and one bound to a CALL RESULT holds what the call hands back (`const h = pick(1, Array)`)
      } else if (!name && (leaf.type === 'CallExpression' || leaf.type === 'OptionalCallExpression'
        || leaf.type === 'TaggedTemplateExpression')) {
        for (const value of callResultValues(leaf, ctx)) visitAliasValues(value.node, depth + 1, thisPath, { ...ctx, ...value.ctx });
      }
    }
  }
  function visitForOfLoop(decl, binding, depth, ctx) {
    if (decl?.type !== 'VariableDeclarator' || decl.init || decl.id?.type !== 'Identifier') return false;
    const loop = forXHeadLoopPath(bindingDeclarationPath(binding));
    const elements = loop?.node.type === 'ForOfStatement' && !loop.node.await && mutationLoopElements(loop, { ...ctx, programNode });
    if (!elements) return false;
    if (elements.unknownElements) {
      hasUnknownOwners = true;
      names.add(NO_OTHER_MUTATION_OWNER);
    }
    for (const element of elements.unknownElements ? elements.elements ?? [] : elements) {
      const elementCtx = movedOperandContext(ctx, element);
      visitAliasValues(element, depth + 1, elementCtx.path, elementCtx);
    }
    return !binding.constantViolations?.some(site => (site.node ?? site) !== loop.node);
  }
  function visitBinding(identNode, depth, ctx = siteCtx) {
    const { scope, adapter, path } = ctx;
    if (!adapter.hasBinding({ scope, name: identNode.name, path })) {
      // A free name used as the receiver names its own slot. Alias leaves have already been resolved.
      if (depth === 0) names.add(identNode.name);
      return;
    }
    const binding = adapter.getBinding({ scope, name: identNode.name, path });
    // keyed by the DECLARATION node: both adapters build a FRESH binding view per lookup, so
    // identity on the view never matched and the guard never fired. the declaration node is
    // stable across calls - the same key `proxyGlobalRootName`'s own cycle guard uses
    const bindingKey = binding?.node ?? binding;
    if (seenBindings.has(bindingKey)) return;
    if (binding) seenBindings.add(bindingKey);
    const decl = binding?.node;
    if (visitForOfLoop(decl, binding, depth, ctx)) return;
    // delegate the bound-identifier receiver to the read-side canon: it resolves a destructure-leaf alias
    // (`const {Map:M}=globalThis` -> M=Map), a peeled namespace, a multi-hop prototype root - shapes the raw
    // declarator-init value-fan below misses, since the init is the WHOLE rhs (`globalThis`), dropping the
    // `{Map:M}` selector. over-record stays the safe direction; the fan still runs for reassignment unions.
    // runs BEFORE the null-binding bail: the canon answers even where the adapter has no binding
    // OBJECT (estree surfaces TSImportEquals only through the dedicated declaration lookup)
    // Alias leaves already asked the read canon. A direct receiver can reuse this binding
    // only where the read shares the lookup anchor; keep the generic walk's depth charge.
    if (depth === 0) {
      const direct = lookupReadPath(path, identNode) === path
        ? withinAliasWalkBudget(resolveBindingToGlobal, { name: identNode.name, scope, adapter, path, read: identNode, binding })
        : resolveObjectName({ objectNode: identNode, scope, adapter, path });
      if (direct) names.add(direct);
    }
    if (!binding) return;
    // A parameter may receive a constructor at a closed call or through its own default.
    if (binding.kind === 'param') {
      let previousOwner;
      if (aliases?.has(identNode.name)) for (const value of readValues(aliases, identNode, new Set())) {
        let owner = realmGlobalName(programNode, value);
        if (!owner && isMemberAccessNode(value)) {
          const actual = pathOfNode(path, value);
          if (actual) owner = resolveLeafName(value, { ...ctx, scope: actual.scope, path: actual });
          // A setter or non-writable descriptor can keep the earlier value. Only a proven replacement excludes it.
          if (!owner) census?.containerSlotIndex?.argumentOwners?.get(value)?.forEach(candidate => {
            if (typeof candidate === 'string') names.add(candidate);
          });
        }
        if (!owner) {
          const { pureEntryOf } = ALIAS_SCOPE_FACTS.get(aliases);
          const proxy = entryToGlobalHint(pureEntryOf(value));
          if (!UNCOUNTED_WRITES.has(mutated) && isMemberAccessNode(value)
            && possibleRealmSource(programNode, value, pureEntryOf)?.realm) UNCOUNTED_WRITES.add(mutated);
          owner = POSSIBLE_GLOBAL_OBJECTS.has(proxy) ? proxy : NO_OTHER_MUTATION_OWNER;
        }
        if (previousOwner && previousOwner !== owner) names.add(NO_OTHER_MUTATION_OWNER);
        previousOwner = owner;
        names.add(owner);
      }
      for (const value of bindingParamValues(identNode, binding, ctx)) visitAliasValues(value, depth + 1, null, ctx);
      return;
    }
    // a destructure declarator binds a SELECTED slot: the canonical pattern / literal pairer
    // yields the slot's value union (nested patterns, holes, last-wins keys, spread bails), and
    // a receiver-shaped source synthesizes the member (`const { prototype: P } = Array` ->
    // `Array.prototype`), which the leaf resolver keys as the prototype pair
    // the DECLARATION's own path anchors an aliased `this` (`const g = this; g.Promise = shim`)
    // where the `this` textually sits - the write may run from any function below it, and asking
    // the write's own path answered for the wrong frame, silently skipping every UMD-shaped
    // patch. reassignment rhs nodes carry no path, so the declaration anchor over-approximates
    // them (over-record - the safe direction)
    const bindingPath = binding.declarationPath ?? null;
    const patternDeclarator = decl?.type === 'VariableDeclarator' && decl.id && decl.id.type !== 'Identifier';
    if (patternDeclarator) {
      checkRealmSource(decl.init);
      for (const slotValue of patternSlotValues(decl.id, decl.init, identNode.name, { scope, adapter, path, resolveKey })) {
        visitAliasValues(slotValue, depth, bindingPath, ctx);
      }
    }
    // a pattern declarator's init is the WHOLE rhs (`Array` for `{ prototype: P } = Array`):
    // fanning it would smuggle the CONTAINER name and record a spurious static beside the
    // slot fan's correct pair - the selected slot values above are the only sound fan there
    const init = binding.node?.init;
    if (binding.constantViolations?.length && (init?.type === 'ObjectExpression' || init?.type === 'ArrayExpression')) {
      names.add(NO_OTHER_MUTATION_OWNER);
    }
    if (!patternDeclarator) visitAliasValues(init, depth, bindingPath, ctx);
    for (const { node, thisPath } of writtenValueLeaves(binding, identNode.name, ctx)) {
      if (node.type === 'ObjectExpression' || node.type === 'ArrayExpression') names.add(NO_OTHER_MUTATION_OWNER);
      visitAliasLeaves([node], depth, thisPath, { ...ctx, path: thisPath, scope: thisPath?.scope ?? scope });
    }
  }
  function visitPossiblePrototypeOwners(owners) {
    if (owners) for (const owner of owners) {
      const name = `${ owner }.prototype`;
      names.add(name);
      (possible ??= new Set()).add(name);
    }
  }
  // a member-chain target whose root reaches a proxy global through a value fan keys the mutation
  // under the chain's constructor leaf when a reachable root value is a proxy global (over-record -
  // the safe direction). two root shapes fan: a BOUND identifier (`let h; h = c ? other : globalThis;
  // h.Array.of = patch`) fans its init + reassignment union; an INLINE value fan
  // (`(c ? globalThis : self).Array.of = patch`) fans the chain root's own branches
  function visitChainRootAlias(leaf, thisPath = null, ctx = siteCtx) {
    const { scope, adapter, path } = ctx;
    const parts = chainPartsOf(leaf, ctx);
    if (!parts) return;
    // a chain rooted at a CALL reads a slot of what the call returns, and a chain rooted at
    // `arguments` reads what a call site passed: both name the argument, not the root
    if (parts.keys && (parts.rootNode.type === 'CallExpression' || parts.rootNode.type === 'OptionalCallExpression'
      || parts.rootNode.type === 'TaggedTemplateExpression')) {
      const name = walkStaticReceiverChain({
        receiverNode: parts.rootNode,
        walkPath: parts.keys,
        scope,
        adapter,
        path,
        ignoreWrittenSlots: true,
        allowUninitializedCallee: true,
      });
      if (name) names.add(name);
      else for (const value of callYieldedSlotValues(parts.rootNode, parts.keys, ctx)) visitAliasValues(value, 1, null, ctx);
      return;
    }
    // `arguments[i]` reads what the call sites pass, which this census does not follow
    if (parts.keys?.length === 1 && parts.rootNode.type === 'Identifier' && parts.rootNode.name === 'arguments'
      && !adapter.hasBinding({ scope, name: 'arguments', path })) return;
    // an unreadable HOP hides which value off the root was reached (`Array[k].x = v`) - the
    // mutation could sit anywhere under the root, so the ROOT deopts whole
    if (!parts.keys) {
      checkRealmSource(parts.rootNode);
      if (parts.rootNode.type === 'Identifier' && !adapter.hasBinding({ scope, name: parts.rootNode.name, path })) {
        receiverDeopts.add(parts.rootNode.name);
        return;
      }
      // every leaf the fan can name deopts: `box = c ? Array : Map` reaches BOTH constructors, and
      // stopping at the first left the other one trusted under a patch that may have hit it
      for (const { node: valueLeaf, thisPath: leafAnchor } of chainRootValueLeaves(parts.rootNode, thisPath, ctx)) {
        const rootName = resolveLeafName(valueLeaf, {
          ...ctx,
          scope: leafAnchor?.scope ?? scope,
          path: leafAnchor ?? path,
          thisPath: leafAnchor,
        });
        if (rootName && rootName !== NO_OTHER_MUTATION_OWNER) receiverDeopts.add(rootName);
        // A direct dynamic array read may select any element, as in a lowered for-of.
        // A following hop changes the receiver; class instance fields are not static slots.
        else if (valueLeaf.type === 'ArrayExpression'
          && peelSequenceTail(unwrapRuntimeExpr(leaf.object), { step: unwrapRuntimeExpr }) === parts.rootNode) {
          // Elements belong to the array's frame, including an array assigned from another scope.
          const arrayPath = pathOfNode(path, valueLeaf);
          if (arrayPath) for (const value of containerSlotNodes(valueLeaf)) {
            visitAliasValues(value, 1, arrayPath, { ...ctx, scope: arrayPath.scope, path: arrayPath });
          }
        }
      }
      return;
    }
    if (parts.keys.length && parts.rootNode.type === 'Identifier' && restCopies?.has(parts.rootNode.name)) {
      for (const ctor of copiedSlotMutationNames(parts.rootNode.name, parts.keys, ctx)) names.add(ctor);
    }
    // Select writes by the carrier's binding before following a saved constructor.
    // The initializer of its alias can live outside the carrier's scope.
    const carrier = parts.rootNode;
    const written = carrier.type === 'Identifier' && ALIAS_SCOPE_FACTS.get(aliases)?.receiverWrites;
    if (written?.size) {
      const owner = aliasBindingKey(aliases, carrier.name, aliasReferenceScopes(aliases, carrier));
      const slots = written.get(owner);
      if (slots && parts.keys.some((_, at) => slots.has(JSON.stringify(parts.keys.slice(0, at + 1))))) {
        for (const value of chainSlotValues(aliases, leaf, escapeWalkStateFor(written), written, null, true).values) {
          const name = realmGlobalName(programNode, value);
          if (name) names.add(name);
        }
      }
    }
    if (parts.keys.length === 1 && parts.keys[0] === 'prototype' && carrier.type === 'Identifier'
      && aliases && adapter.getBinding({ scope, name: carrier.name, path, read: carrier })?.kind === 'param') {
      const values = chainRootValues(aliases, carrier, new Set(), ALIAS_SCOPE_FACTS.get(aliases).realmRoots);
      visitPossiblePrototypeOwners(valueSetAnswers(values).realmGlobalNames
        ??= new Set(values.map(value => realmGlobalName(programNode, value)).filter(Boolean)));
      visitPossiblePrototypeOwners(ESCAPE_CENSUS.get(programNode)?.possibleWriterSources?.(carrier));
    }
    const prototype = parts.keys.length > 1 && parts.keys.at(-1) === 'prototype';
    const keys = prototype ? parts.keys.slice(0, -1) : parts.keys;
    if (keys.slice(0, -1).some(key => !POSSIBLE_GLOBAL_OBJECTS.has(key))) return;
    const name = prototype ? `${ keys.at(-1) }.prototype` : keys.at(-1);
    checkRealmSource(carrier, name);
    if (carrier.type === 'Identifier' && aliases?.has(carrier.name)
      && adapter.getBinding({ scope, name: carrier.name, path })?.kind === 'param'
      && (readsOffRealm(programNode, aliases, prototype ? unwrapRuntimeExpr(leaf.object) : leaf)
        || chainRootValues(aliases, carrier, new Set(), ALIAS_SCOPE_FACTS.get(aliases).realmRoots)
          .some(value => POSSIBLE_GLOBAL_OBJECTS.has(entryToGlobalHint(ALIAS_SCOPE_FACTS.get(aliases).pureEntryOf(value)))))) {
      names.add(name);
      (possible ??= new Set()).add(name);
      return;
    }
    for (const { node: valueLeaf, thisPath: leafAnchor } of chainRootValueLeaves(parts.rootNode, thisPath, ctx)) {
      // ... an alias of `arguments` (`const a = arguments; a[0].from = patched`) reads the slot the
      // way the bare spelling does
      if (valueLeaf.type === 'Identifier' && valueLeaf.name === 'arguments' && parts.keys.length === 1
        && !adapter.hasBinding({ scope, name: 'arguments', path })) continue;
      const rootName = resolveLeafName(valueLeaf, {
        ...ctx,
        scope: leafAnchor?.scope ?? scope,
        path: leafAnchor ?? path,
        thisPath: leafAnchor,
      });
      if (rootName && POSSIBLE_GLOBAL_OBJECTS.has(rootName)) {
        names.add(name);
        return;
      }
    }
  }
  // A bound root contributes its initializer and later writes, each at its own position.
  // An inline composite contributes its branches at the enclosing expression.
  function chainRootValueLeaves(rootNode, thisPath = null, ctx = siteCtx) {
    const { scope, adapter, path } = ctx;
    const leaves = [];
    let anchor = thisPath;
    if (rootNode.type === 'Identifier') {
      if (!adapter.hasBinding({ scope, name: rootNode.name, path })) return [];
      const binding = adapter.getBinding({ scope, name: rootNode.name, path });
      if (!binding) return [];
      anchor = binding.declarationPath ?? thisPath;
      // pattern declarator: the name holds a SLOT of the init - fan the paired slot values,
      // never the container (the `visitBinding` discipline; the raw init smuggled the
      // container name into the deopt census)
      const decl = binding.node;
      const patternDeclarator = decl?.type === 'VariableDeclarator' && decl.id && decl.id.type !== 'Identifier';
      const initValues = patternDeclarator
        ? patternSlotValues(decl.id, decl.init, rootNode.name, { scope, adapter, path, resolveKey })
        : [identifierDeclaratorInit(binding), ...bindingParamValues(rootNode, binding, ctx)];
      for (const valueNode of initValues) if (valueNode) valueFanLeaves(valueNode, leaves);
      return [...leaves.map(node => ({ node, thisPath: anchor })), ...writtenValueLeaves(binding, rootNode.name, ctx)];
    }
    valueFanLeaves(rootNode, leaves);
    return leaves.map(node => ({ node, thisPath: anchor }));
  }
  const targetNode = unwrapRuntimeExpr(wrappedTarget);
  const target = valueFanLeaves(targetNode, []);
  for (const leaf of target) {
    if (leaf.type === 'Identifier') {
      visitBinding(leaf, 0);
    } else {
      const name = resolveLeafName(leaf, siteCtx);
      if (name) names.add(name);
      else if (leaf.type === 'MemberExpression' || leaf.type === 'OptionalMemberExpression') visitChainRootAlias(leaf);
      else if (leaf.type === 'CallExpression' || leaf.type === 'OptionalCallExpression' || leaf.type === 'TaggedTemplateExpression') {
        for (const value of callResultValues(leaf)) visitAliasValues(value.node, 1, null, { ...siteCtx, ...value.ctx });
      }
    }
  }
  let unknownOwners;
  if (hasUnknownOwners) {
    unknownOwners = new Set();
    for (const owner of STATIC_OWNERS) if (!names.has(owner)) {
      unknownOwners.add(owner);
      names.add(owner);
    }
  }
  // A selected slot or expression receives one write, even when several constructors can reach it.
  const selectedOwner = selectedAlias || target.length > 1 || isMemberAccessNode(targetNode);
  if (names.delete(NO_OTHER_MUTATION_OWNER) || names.size > 1 && selectedOwner) possible = names;
  // A setter can replace its own descriptor before a later getter supplies the target.
  if (names.size && isMemberAccessNode(targetNode) && recordedSlotWrite(programNode, CTOR_ALIAS_INITS.get(programNode), targetNode)) {
    const source = followConstLiteralAlias(targetNode.object, siteCtx);
    if (source?.type === 'ObjectExpression' && objectLiteralSlotMember(source, memberKeyName(targetNode), 'set')?.kind === 'set') {
      possible = names;
    }
  }
  return { names: [...names], receiverDeopts: [...receiverDeopts], possible, unknownOwners };
}
