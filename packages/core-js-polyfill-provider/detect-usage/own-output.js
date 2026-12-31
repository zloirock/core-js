// recognition of the plugins' OWN OUTPUT: a pass over a file a prior pass (either
// emitter, either plugin, any config) already transformed must not claim the spellings
// that pass deliberately left - or the file grows per pass. every census here answers one
// such spelling by SHAPE, injector-free where it can (prepasses run before any injector
// exists), and takes the `isPureImportSource` test bound to the active package via
// `pureImportSourceTest`. semantics live here so both plugins' dispatchers gate on the
// same family; the emitters only bind their injector state
import { pureImportSubpath } from '../helpers/path-normalize.js';
import { entryToGlobalHint, hasOwnStaticDefinition, resolve as resolveBuiltIn } from '../index.js';
import { ORPHAN_REF_PATTERN, UNUSED_NAME_PATTERN } from '../injector-base.js';
import { isKnownGlobalName, isSourcedSymbolIteratorMeta } from './globals.js';
import { destructurePatternHostPath, PATTERN_CHAIN_TYPES } from './destructure.js';
import {
  consumableHopSlotName,
  computedKeyWellKnownSymbolName,
  MINTED_STATIC_NAME,
  peelChainRootValue,
  peelReceiverSequenceTail,
  pureEntryTarget,
  pureInstanceMethod,
  resolveKey,
  symbolKeyFromSource,
} from './resolve.js';
import {
  aliasDeclScope,
  argumentOverridesSlot,
  bindingDeclaratorNode,
  bindingDeclarationPath,
  canonAnswerTable,
  climbTransparentWrapperPath,
  closestBindingVisibleAtUse,
  inheritedStaticOwner,
  isPropertyNode,
  importBindingView,
  patternSlotTarget,
  patternSlotHost,
  POSSIBLE_GLOBAL_OBJECTS,
  SKIPPABLE_WRAPPER_TYPES,
  blocksUidSlot,
  defaultImportSourcesOf,
  definedBranchOfGuardConditional,
  destructureReceiverSlot,
  destructureReceiverNode,
  singleReturnBodyExpression,
  foldedPropertyKeyName,
  flattenBranchingValueNodes,
  FUNCTION_LIKE_NODE_TYPES,
  hoistedRequireSource,
  identifierDeclaratorInit,
  initializerReachesRead,
  isMemberAccessNode,
  isNullLiteralNode,
  isReassignedBeyondDeclarator,
  jsxIdentifierReferencesBinding,
  kebabToCamel,
  memberKeyName,
  nodeCarriesSourceSpan,
  peelParenAndTSSlotPath,
  openContinuationEnd,
  pathOfNode,
  prologueEndIndex,
  pureImportEntryOf,
  staticCaptureName,
  testsOriginalStatic,
  testsStaticWriteFlag,
  pureImportSourceEntry,
  provablyPrecedes,
  walkAstNodes,
  reassignmentDominatesUsage,
  receiverSpineChild,
  requireCallSource,
  resolveFallbackReceiver,
  rootProgramOf,
  statementListOf,
  tsImportEqualsRequireSource,
  unwrapExportedDeclaration,
  unwrapRuntimeExpr,
  walkPatternIdentifiers,
  wrapperLiteralEntries,
} from '../helpers/ast-patterns.js';

// the full test bag the censuses take, bound to a live injector: the source test plus the
// own-pass exclusion (a name THIS pass minted is a sibling emission, not a prior pass's).
// memoized per injector (one per file) - the bag also carries the per-program shape gate
// below, so ordinary source skips the import-based censuses
const TESTS_BY_INJECTOR = new WeakMap();
export function ownOutputTests(injector) {
  let tests = TESTS_BY_INJECTOR.get(injector);
  if (!tests) {
    const shapeByProgram = new WeakMap();
    const memoByScope = new WeakMap();
    tests = {
      packages: injector.packages ?? [injector.pkg],
      isPureImportSource: pureImportSourceTest(injector.packages ?? [injector.pkg]),
      isOwnPassBinding: name => injector.isOwnPassPureBinding(name),
      mintedEntry: name => injector.isOwnPassPureBinding(name) && injector.getPureImport?.(name)?.entry,
      isOwnPassName: name => injector.isOwnPassGeneratedName?.(name) === true,
      // Without imports, only a visible source memo can open the bundled-output proof.
      // Scope names are shared by both parsers. Newly minted refs belong to this pass,
      // so a cached absence stays valid; a prior-output pass gets fresh scope objects.
      scopeMayHoldOwnMemo(scope) {
        const cached = memoByScope.get(scope);
        if (cached !== undefined) return cached;
        const pending = [];
        let may = false;
        for (let cur = scope; cur; cur = cur.parent) {
          const known = memoByScope.get(cur);
          if (known !== undefined) {
            may = known;
            break;
          }
          pending.push(cur);
          const { bindings } = cur;
          if (bindings) for (const name of Object.keys(bindings)) if (ORPHAN_REF_PATTERN.test(name) && !tests.isOwnPassName(name)) {
            may = true;
            break;
          }
          if (may) break;
        }
        for (const cur of pending) memoByScope.set(cur, may);
        return may;
      },
      // Most own-output proofs require a prior-pass pure binding. Scan once per file,
      // not per claim. A bundled memo can instead prove ownership at its capture;
      // checking that local shape needs no additional whole-program scan.
      programMayHoldOwnOutput(rootNode, includePendingImports = false) {
        // Requeued guards can precede insertion of this pass's import declarations.
        // Only their guard check needs pending imports; prior-output censuses keep
        // the cached source verdict instead of running on every later member read.
        if (includePendingImports && injector.pureImports?.size) return true;
        let may = shapeByProgram.get(rootNode);
        if (may === undefined) {
          may = false;
          const statements = rootNode?.body;
          if (statements) for (const stmt of statements) {
            // the export wrapper / modifier changes nothing about what the binding holds
            const decl = unwrapExportedDeclaration(stmt);
            if (decl?.type === 'ImportDeclaration' && tests.isPureImportSource(decl.source?.value ?? '')) {
              may = true;
              break;
            }
            // the TS `import x = require(...)` spelling of the same binding
            if (decl?.type === 'TSImportEqualsDeclaration'
              && tests.isPureImportSource(tsImportEqualsRequireSource(decl) ?? '')) {
              may = true;
              break;
            }
            if (decl?.type === 'FunctionDeclaration' && decl.id?.name?.startsWith('_load')
              && decl.body?.body.length === 3 && decl.body.body[0]?.declarations?.length === 1) {
              const required = requireCallSource(decl.body.body[0].declarations[0].init);
              if (required !== null && tests.isPureImportSource(required)) {
                may = true;
                break;
              }
            }
            if (decl?.type !== 'VariableDeclaration') continue;
            for (const declarator of decl.declarations) {
              if (declarator.id?.type !== 'Identifier') continue;
              const required = requireCallSource(declarator.init);
              if (required !== null && tests.isPureImportSource(required)) {
                may = true;
                break;
              }
              // ... and a binding wearing the MINTED spelling with no import behind it at all: a
              // bundler rewrote that import into its own module call, and the name is the only thing
              // this file keeps of it - without this the whole family skips a bundled re-pass
              if (declarator.init && mintedNameTarget(declarator.id.name)?.member) {
                may = true;
                break;
              }
            }
            if (may) break;
          }
          shapeByProgram.set(rootNode, may);
        }
        return may;
      },
    };
    TESTS_BY_INJECTOR.set(injector, tests);
  }
  return tests;
}

// Source ownership is package-based; a flavor directory inside a user module proves nothing.
// Prior output may use another flavor or the resolved absolute root of a configured package.
function pureImportSourceTest(packages) {
  return source => pureImportSubpath(source, packages) !== null;
}

// is `name` bound by a DEFAULT import (or require binding) of the pure package at the
// program root - the one spelling our own channels write. shared by the overwrite-rebind
// and substituted-default censuses; the source table indexes declarations, while the
// visible binding rejects local shadows and reassigned require bindings. Alias followers
// supply the declaration scope of the value they read, rather than the later use's scope
// A host without a TS import-equals binding still uses the source table's declaration
function pureDefaultImportBinding(path, name, { isPureImportSource, isOwnPassBinding }, scope = path.scope) {
  const root = rootProgramOf(path);
  const source = defaultImportSourcesOf(root).get(name) ?? null;
  if (source === null || isOwnPassBinding?.(name) || !isPureImportSource(source)) return false;
  const binding = closestBindingVisibleAtUse(scope?.getBinding(name), path, {
    outer: hidden => hidden.scope?.parent?.getBinding(name),
  });
  if (!binding) return true;
  if (isReassignedBeyondDeclarator(binding) || aliasDeclScope(binding, scope)?.path?.node !== root) return false;
  // Another transform may rewrite a source without changing the program's length.
  // The name index is a candidate lookup; the live declaration proves ownership.
  const declaration = bindingDeclarationPath(binding);
  const liveSource = tsImportEqualsRequireSource(declaration?.node)
    ?? importBindingView(declaration?.node, declaration?.parentPath?.node).importSource;
  return liveSource !== null && isPureImportSource(liveSource);
}

// the SUBSTITUTED DEFAULT a prior pass left in place (`({ [(se, 'k')]: f = _X } = R)` -
// the prop's default IS the pure import): re-claiming it re-extracts a sentinel and a
// degenerate guard per pass. constrained to COMPUTED keys - the one position our
// SE-key-assign route leaves this spelling in
function defaultHoldsPureImport(path, tests) {
  const prop = path.node;
  if (!prop?.computed || prop.value?.type !== 'AssignmentPattern') return false;
  const right = unwrapRuntimeExpr(prop.value.right);
  if (right?.type !== 'Identifier') return false;
  const target = pureEntryTarget(pureImportEntryOf(path, right.name, tests.packages));
  return !!target && (target.member ?? target.global) === foldedPropertyKeyName(prop)
    && pureDefaultImportBinding(path, right.name, tests);
}

// the (global, member) a MINTED NAME spells, read back where the import that bound it is no longer
// visible: a bundler rewrites every import into its own module call, so a pass over bundled output
// sees the binding by name alone and the whole own-output family went blind there - the guard it
// wrote was re-claimed and nested one level per pass. the name is enough to say WHICH read it stands
// for, and the definitions confirm it names a real one; the three-way agreement the caller then owes
// is the same one an import-backed spelling owes, so a user binding wearing the shape decides nothing
const MINTED_CTOR_NAME = /^_+(?<global>[A-Z]\w*)$/u;
function mintedNameTarget(name) {
  const statik = MINTED_STATIC_NAME.exec(name ?? '');
  if (statik) {
    const { global, member } = statik.groups;
    return hasOwnStaticDefinition(global, member) ? { global, member } : null;
  }
  const ctor = MINTED_CTOR_NAME.exec(name ?? '');
  return ctor ? { global: ctor.groups.global, member: null } : null;
}

function isEmptyBindCall(call, fnName, objName) {
  const bind = call?.callee;
  const invoker = bind?.object;
  return call?.type === 'CallExpression' && memberKeyName(bind) === 'bind' && memberKeyName(invoker) === 'call'
    && unwrapRuntimeExpr(invoker.object)?.type === 'FunctionExpression'
    && call.arguments.length === 2 && call.arguments[0].name === fnName && call.arguments[1].name === objName;
}

// The emitted bind saves the object and method, then binds that method to the saved object.
// Optional hops wrap the same tail in null checks. Recover the receiver at the first hop.
function sealedBindBase(node) {
  let tail = unwrapRuntimeExpr(node);
  let firstGuard;
  while (tail?.type === 'ConditionalExpression' && tail.test?.operator === '=='
    && isNullLiteralNode(tail.test.right) && tail.consequent?.operator === 'void') {
    firstGuard ??= unwrapRuntimeExpr(tail.test.left);
    tail = unwrapRuntimeExpr(tail.alternate);
  }
  if (tail?.type !== 'SequenceExpression') return null;
  const store = tail.expressions.at(-2);
  const choice = tail.expressions.at(-1);
  if (store?.operator !== '=' || store.left.type !== 'Identifier' || choice?.type !== 'ConditionalExpression'
    || choice.test?.operator !== '==' || !isNullLiteralNode(choice.test.right)
    || choice.consequent?.name !== store.left.name || choice.test.left?.name !== store.left.name) return null;
  const read = unwrapRuntimeExpr(store.right);
  const obj = isMemberAccessNode(read) ? read.object : read?.arguments?.[0];
  if (obj?.type !== 'Identifier' || !isEmptyBindCall(choice.alternate, store.left.name, obj.name)) return null;
  if (!firstGuard) {
    const [saved] = tail.expressions;
    return tail.expressions.length === 3 && saved.operator === '=' && saved.left.name === obj.name
      ? unwrapRuntimeExpr(saved.right) : null;
  }
  if (firstGuard.operator === '=') return unwrapRuntimeExpr(firstGuard.right);
  if (firstGuard.type !== 'SequenceExpression' || firstGuard.expressions.length !== 2) return null;
  const [base, method] = firstGuard.expressions;
  if (method.operator !== '=' || !isMemberAccessNode(method.right)) return null;
  const captured = base.operator === '=' ? base.left : base;
  if (captured.name !== method.right.object?.name) return null;
  if (base.operator !== '=') return method.right;
  return base.right.type === 'Identifier' ? { ...method.right, object: base.right } : unwrapRuntimeExpr(base.right);
}

// A member read emitted by `renderSealedMethodBind` inside a tagged-template tag.
// The source member sat in `TaggedTemplateExpression.tag`, where pure prototype helpers
// decline substitution while computed-key children remain live.
export function isOwnSealedBindTagRead(node, path) {
  if (!path || path.node !== node || !isMemberAccessNode(node)) return false;
  const assignPath = climbTransparentWrapperPath(path).parentPath;
  const assign = assignPath?.node;
  if (assign?.type !== 'AssignmentExpression' || assign.operator !== '='
    || unwrapRuntimeExpr(assign.right) !== node || assign.left?.type !== 'Identifier') return false;
  const seqPath = climbTransparentWrapperPath(assignPath).parentPath;
  const seq = seqPath?.node;
  if (seq?.type !== 'SequenceExpression') return false;
  const last = seq.expressions.at(-1);
  const object = unwrapRuntimeExpr(node.object);
  if (seq.expressions.at(-2) !== assign || object?.type !== 'Identifier'
    || last?.type !== 'ConditionalExpression' || !isEmptyBindCall(last.alternate, assign.left.name, object.name)) return false;
  for (let cur = climbTransparentWrapperPath(seqPath), up = cur.parentPath; up?.node; up = cur.parentPath) {
    if (up.node.type === 'TaggedTemplateExpression') return up.node.tag === cur.node;
    if (up.node.type === 'ConditionalExpression' && (up.node.consequent === cur.node || up.node.alternate === cur.node)) {
      cur = climbTransparentWrapperPath(up);
      continue;
    }
    if (up.node.type === 'SequenceExpression' && up.node.expressions.at(-1) === cur.node) {
      cur = climbTransparentWrapperPath(up);
      continue;
    }
    return false;
  }
  return false;
}

// the read a guard's alternate keeps, peeled to `<bare receiver>.<member>` through the
// composition our render leaves above it (a call, a TS wrapper or a memoized scalar default)
function guardedReadLeaf(node, path, key = null) {
  for (let cur = unwrapRuntimeExpr(node); cur;) {
    const base = sealedBindBase(cur);
    if (base) {
      cur = base;
      continue;
    }
    if (cur.operator === 'delete') {
      cur = unwrapRuntimeExpr(cur.argument);
      continue;
    }
    if (cur.type === 'CallExpression' || cur.type === 'OptionalCallExpression') {
      cur = unwrapRuntimeExpr(memberKeyName(cur.callee) === 'bind' && memberKeyName(cur.callee.object) === 'call'
        && cur.arguments?.[0] ? cur.arguments[0] : cur.callee);
      continue;
    }
    if (cur.type === 'ConditionalExpression') {
      const test = unwrapRuntimeExpr(cur.test);
      const read = unwrapRuntimeExpr(test?.left);
      const absent = unwrapRuntimeExpr(test?.right);
      const kept = unwrapRuntimeExpr(cur.alternate);
      if (test?.type !== 'BinaryExpression' || test.operator !== '==='
        || absent?.type !== 'UnaryExpression' || absent.operator !== 'void' || absent.argument?.value !== 0
        || read?.type !== 'AssignmentExpression' || read.operator !== '=' || read.left?.type !== 'Identifier'
        || kept?.type !== 'Identifier' || kept.name !== read.left.name) return null;
      cur = unwrapRuntimeExpr(read.right);
      continue;
    }
    if (cur.type !== 'MemberExpression' && cur.type !== 'OptionalMemberExpression') return null;
    const object = unwrapRuntimeExpr(cur.object);
    if (object?.type === 'Identifier') {
      const member = memberKeyName(cur) ?? (cur === path?.node ? key : null);
      return member === null ? null : { receiver: object.name, member };
    }
    cur = object;
  }
  return null;
}

// Identify the guarded static through its standalone entry or its full constructor import.
function servedStaticTarget(method, path, tests) {
  const key = method?.type === 'MemberExpression' && memberKeyName(method);
  const source = key ? method.object : method;
  if (source?.type !== 'Identifier' && source?.type !== 'CallExpression') return null;
  const target = pureEntryTarget(servedArmEntry(source, path, tests));
  if (!key) return target;
  return target && !target.member && hasOwnStaticDefinition(target.global, key) ? { global: target.global, member: key } : null;
}

// A saved constructor can be restored. Keep the native method arm only for a matching realm capture.
function testsCapturedConstructor(test, target, receiver, path, tests) {
  if (!target?.member) return false;
  test = peelReceiverSequenceTail(test);
  while (test?.operator === '&&' && (testsStaticWriteFlag(test.right, target.global, target.member, { inherited: true })
    || testsOriginalStatic(test.right, target.member, receiver))) {
    test = peelReceiverSequenceTail(test.left);
  }
  if (test?.operator === '||' && testsStaticWriteFlag(test.left, 'globalThis', target.global)) test = unwrapRuntimeExpr(test.right);
  const compare = unwrapRuntimeExpr(test?.right);
  const eq = compare?.operator === '||' && testsStaticWriteFlag(compare.left, 'globalThis', target.global) ? compare.right : compare;
  const guard = test?.left;
  if (test?.operator !== '&&' || guard?.operator !== '!=' || guard.left?.name !== receiver || !isNullLiteralNode(guard.right)
    || eq?.operator !== '===') return false;
  const current = eq.left;
  if (current.name !== receiver && !(current.type === 'CallExpression' && !current.optional && current.arguments.length === 1
    && current.arguments[0].name === receiver && servedArmEntry(current.callee, path, tests) === 'object/get-prototype-of')) return false;
  const id = eq.right.computed && eq.right.property?.value === 0 ? eq.right.object : eq.right;
  const name = staticCaptureName(id, target.global);
  if (!name?.startsWith('_nativeglobalThis$')) return false;
  if (tests?.isOwnPassName?.(name)) return true;
  const binding = path.scope?.getBinding(name);
  const init = identifierDeclaratorInit(binding);
  const boxed = id !== eq.right;
  if (!init || boxed !== (init.operator === '||')) return false;
  function loadsOriginal(value, at) {
    const read = boxed ? value?.operator === '||' && value.left.name === name
      && value.right.type === 'ArrayExpression' && value.right.elements.length === 1 && value.right.elements[0] : value;
    return read?.type === 'MemberExpression' && memberKeyName(read) === target.global
      && nativeStaticSourceOwner(read, at, tests) === 'globalThis';
  }
  if (!loadsOriginal(init, bindingDeclarationPath(binding) ?? path)) return false;
  if (!isReassignedBeyondDeclarator(binding)) return true;
  if (!boxed) return false;
  // Early calls may initialize the same box. A source assignment can replace it altogether.
  const answers = canonAnswerTable(testsCapturedConstructor, [tests]);
  let valid = answers?.get(init);
  if (valid === undefined) {
    valid = binding.constantViolations.every(violation => {
      const write = violation.node?.type === 'Identifier' ? violation.parentPath : violation;
      return write?.node?.operator === '=' && write.node.left.name === name && loadsOriginal(write.node.right, write);
    });
    answers?.set(init, valid);
  }
  return valid;
}

// Follow only the continuation of a served call, never its arguments or computed keys.
function servedStaticArm(node, path, tests) {
  let cur = sealedBindBase(node) ?? unwrapRuntimeExpr(node);
  while (cur) {
    if (path && servedStaticTarget(cur, path, tests)) break;
    if (cur.type === 'CallExpression' || cur.type === 'OptionalCallExpression') cur = unwrapRuntimeExpr(cur.callee);
    else if (isMemberAccessNode(cur)) cur = unwrapRuntimeExpr(cur.object);
    else if (cur.operator === 'delete') cur = unwrapRuntimeExpr(cur.argument);
    else break;
  }
  return cur;
}

// A rendered .call or .bind can be below the rest of the optional chain.
// Locate its own guard without climbing out of an argument or a computed key.
export function comparedInvocation(path, callee, target, pureEntryOf) {
  if (!path?.node.callee || target?.type !== 'Identifier') return null;
  const key = memberKeyName(path.node.callee);
  if (key !== 'call' && key !== 'bind') return null;
  let end = climbTransparentWrapperPath(openContinuationEnd(path.node, path.parentPath) ?? path);
  if (end?.parentPath?.node.operator === 'delete') end = climbTransparentWrapperPath(end.parentPath);
  let parent = end?.parentPath?.node;
  if (parent?.operator === '=' && parent.right === end.node) {
    const sequence = climbTransparentWrapperPath(end.parentPath.parentPath);
    const guard = sequence?.parentPath;
    const base = sealedBindBase(guard?.node);
    if (!base || guard.node.type !== 'ConditionalExpression' || guard.node.alternate !== sequence.node) return null;
    const saved = unwrapRuntimeExpr(guard.node.test?.left);
    if (saved?.operator === '=' && saved.left.name === callee.name) callee = base;
    else if (saved?.type === 'SequenceExpression' && saved.expressions[0].left?.name === target.name
      && saved.expressions[1].left?.name === callee.name) {
      callee = base;
      target = base.object;
    } else return null;
    end = climbTransparentWrapperPath(guard);
    parent = end.parentPath?.node;
  }
  if (parent?.type !== 'ConditionalExpression' || parent.alternate !== end.node) return null;
  let arm = unwrapRuntimeExpr(parent.consequent);
  if (isMemberAccessNode(callee) && arm?.type === 'ConditionalExpression') arm = unwrapRuntimeExpr(arm.consequent);
  const entry = pureEntryTarget(pureEntryOf(servedStaticArm(arm)));
  if (!entry?.member) return null;
  let test = peelReceiverSequenceTail(parent.test);
  while (test?.operator === '&&' && testsStaticWriteFlag(test.right, entry.global, entry.member, { inherited: true })) {
    test = peelReceiverSequenceTail(test.left);
  }
  if (isMemberAccessNode(callee)) {
    const eq = test?.right;
    const capture = eq?.right;
    return callee.object?.name === target?.name && entry.member === memberKeyName(callee)
      && eq?.operator === '===' && eq.left.name === target.name
      && staticCaptureName(capture?.computed ? capture.object : capture, entry.global)?.startsWith('_nativeglobalThis$') ? entry : null;
  }
  const saved = unwrapRuntimeExpr(test?.left);
  return saved?.operator === '=' && saved.left?.name === callee.name
    && testsOriginalStatic(test, entry.member, target.name) ? entry : null;
}

// does this conditional's TEST already settle the alternate's claim? our shadow-alias render is
// `h === Ctor ? _X : h.of`, and what makes the alternate off limits is the test, not the member: on
// that arm `h` is provably NOT the global `_X` was minted for, so a claim there would polyfill a
// value that global's polyfill has nothing to do with - our own kept read and a foreign member
// under the same test alike. a test against ANOTHER global settles nothing: `h` may still be this
// one, and the alternate keeps its claim. a call the guard absorbed is spelled in every branch
// (`h === Ctor ? _X(a) : h.of(a)`), so the consequent names the static through its callee
function ownGuardRenderShape(conditional, path, tests, key = null) {
  let consequent = unwrapRuntimeExpr(conditional.consequent);
  const read = guardedReadLeaf(conditional.alternate, path, key);
  if (!read) return false;
  if (consequent?.type === 'ConditionalExpression') {
    let innerTest = peelReceiverSequenceTail(consequent.test);
    const innerFlags = [];
    while (innerTest?.operator === '&&' && unwrapRuntimeExpr(innerTest.right)?.operator === '!') {
      innerFlags.push(innerTest.right);
      innerTest = peelReceiverSequenceTail(innerTest.left);
    }
    if (testsOriginalStatic(innerTest, read.member, read.receiver)) {
      const innerArm = servedStaticArm(consequent.consequent, path, tests);
      const innerTarget = servedStaticTarget(innerArm, path, tests);
      if (!innerFlags.length || innerTarget?.member === read.member
        && innerFlags.every(flag => testsStaticWriteFlag(flag, innerTarget.global, read.member, { inherited: true }))) {
        consequent = innerArm;
      }
    }
  }
  consequent = servedStaticArm(consequent, path, tests);
  let target = servedStaticTarget(consequent, path, tests);
  if (target?.member === read.member && testsCapturedConstructor(conditional.test, target, read.receiver, path, tests)) return true;
  if (consequent?.type === 'Identifier') {
    target ??= pureEntryTarget(pureImportEntryOf(path, consequent.name, tests?.packages)) ?? mintedNameTarget(consequent.name);
  }
  if (!target) return false;
  let test = unwrapRuntimeExpr(conditional.test);
  if (target.member === null && read.member === target.global && testsStaticWriteFlag(test, 'globalThis', target.global)) return true;
  while (test?.operator === '&&') {
    const check = unwrapRuntimeExpr(test.right);
    const presence = check?.operator === '!' && unwrapRuntimeExpr(check.argument);
    const flagged = target.member === null ? testsStaticWriteFlag(check, 'globalThis', target.global)
      : testsStaticWriteFlag(check, target.global, target.member, { inherited: true });
    if (flagged || testsCapturedConstructor(check, target, read.receiver, path, tests)
      || testsOriginalStatic(check, read.member, read.receiver)
      || presence?.operator === 'in'
      && presence.left?.value === read.member && presence.right?.type === 'Identifier'
      && presence.right.name === read.receiver) {
      test = unwrapRuntimeExpr(test.left);
    // Babel prints consecutive && operands without preserving their grouping.
    } else if (test.left?.operator === '&&'
      && testsCapturedConstructor({ ...test, left: test.left.right }, target, read.receiver, path, tests)) {
      test = unwrapRuntimeExpr(test.left.left);
    } else break;
  }
  if (test?.type !== 'BinaryExpression' || test.operator !== '===') return false;
  const left = unwrapRuntimeExpr(test.left);
  const right = unwrapRuntimeExpr(test.right);
  // the render spells the receiver first, but the test is symmetric - take whichever side is it
  const against = left?.type === 'Identifier' && left.name === read.receiver ? right
    : right?.type === 'Identifier' && right.name === read.receiver ? left : null;
  const compared = comparedGlobal(against, path, tests);
  if (compared === null) return false;
  // A realm guard substitutes the GLOBAL itself rather than one of its statics.
  // Its raw branch still owes the selected object's property or nullish TypeError.
  return target.member === null
    ? POSSIBLE_GLOBAL_OBJECTS.has(compared) && read.member === target.global
    : compared === target.global && read.member === target.member;
}

// The literal supplies this exact imported method when the source store did not run.
// On a later pass the other arm must still read the user's property on the real owner.
// With a resolved key, name the constructor this wrapper serves: another value of the alias still needs its own method.
export function ownStaticWriteReceiver(node, path, tests, resolvedKey = null) {
  const outer = peelReceiverSequenceTail(node.object);
  // An optional read first lets its own null receiver through. Another value for null belongs to the source.
  const choice = resolvedKey && outer?.test?.operator === '==' && isNullLiteralNode(outer.test.right)
    ? peelReceiverSequenceTail(outer.alternate) : outer;
  if (choice?.type !== 'ConditionalExpression' || choice.consequent.type !== 'ObjectExpression'
    || choice.consequent.properties.length !== 1 || choice.alternate.type !== 'Identifier') return false;
  const owner = choice.alternate.name;
  const key = resolvedKey ?? memberKeyName(node);
  if (!key || foldedPropertyKeyName(choice.consequent.properties[0]) !== key) return false;
  let method = choice.consequent.properties[0].value;
  if (method?.type === 'CallExpression' && memberKeyName(method.callee) === 'bind'
    && method.arguments.length === 1 && method.arguments[0].name === owner) method = method.callee.object;
  const target = servedStaticTarget(method, path, tests);
  if (target?.member !== key || choice !== outer && (outer.test.left.name !== owner || outer.consequent.name !== owner)) return false;
  let test = unwrapRuntimeExpr(choice.test);
  if (test?.operator === '&&') {
    const left = unwrapRuntimeExpr(test.left);
    const call = left?.operator === '!' && unwrapRuntimeExpr(left.argument);
    if (call?.type === 'CallExpression' && call.arguments.length === 2 && call.arguments[1]?.value === key
      && servedArmEntry(unwrapRuntimeExpr(call.callee), path, tests) === 'object/has-own') {
      test = unwrapRuntimeExpr(test.right);
    }
  }
  return (testsCapturedConstructor(test, target, owner, path, tests) || target.global === owner
    && (testsStaticWriteFlag(test, owner, key, { inherited: true }) || Boolean(testsOriginalStatic(test, key, owner)))) && target.global;
}

function comparedGlobalEntry(node, path, tests) {
  if (node?.type === 'Identifier') {
    return pureImportEntryOf(path, node.name, tests?.packages) ?? (tests ? servedArmEntry(node, path, tests) : null);
  }
  return node?.type === 'CallExpression' && tests ? servedArmEntry(node, path, tests) : null;
}

// the global an identity test compares against: a global core-js never replaces is tested against its
// BARE name, a replaced one against the minted constructor binding - an inherited pre+post import can
// still belong to this injector, and the completed test protects its raw arm whichever pass allocated
// the import - and one whose raw name is unsafe (a local shadow, a constructor the set does not carry)
// against the realm entry's member of that name (`_globalThis.Promise`); null for any other spelling
function comparedGlobal(against, path, tests) {
  if (against?.type === 'Identifier' || against?.type === 'CallExpression') {
    const entry = comparedGlobalEntry(against, path, tests);
    if (entry !== null) return pureEntryTarget(entry)?.global ?? null;
    return against.type === 'Identifier' ? mintedNameTarget(against.name)?.global ?? against.name : null;
  }
  const realm = against?.type === 'MemberExpression' && !against.computed ? unwrapRuntimeExpr(against.object) : null;
  if (against?.property?.type !== 'Identifier') return null;
  const entry = comparedGlobalEntry(realm, path, tests);
  return entry !== null && POSSIBLE_GLOBAL_OBJECTS.has(pureEntryTarget(entry)?.global) ? against.property.name : null;
}

// the raw read OUR shadow-alias guard deliberately keeps (`h === Ctor ? _X : h.of` - the
// alternate reads the shadowed value): a pass over our own output must not claim it again,
// or the guard nests one level per pass
function guardedAliasAlternateRead(path, tests, key) {
  // the read may sit DEEPER in the alternate (`h === Ctor ? _X : h.from.bind(h)` claims
  // `h.from`): climb the expression composition to the guard, then ask whose arm we rode
  let cur = path;
  for (let up = cur.parentPath; up?.node; cur = up, up = up.parentPath) {
    const parent = up.node;
    if (parent.type === 'ConditionalExpression') {
      // A default's test reads the raw slot beneath the outer identity guard. Its user
      // fallback stays live; only the memoized read climbs through to that outer guard.
      if (parent.test === cur.node && (guardedReadLeaf(parent, path, key)
        || sealedBindBase(parent))) continue;
      return parent.alternate === cur.node && ownGuardRenderShape(parent, path, tests, key);
    }
    if (parent.operator === 'delete' && parent.argument === cur.node) continue;
    if (parent.type === 'AssignmentExpression' && parent.operator === '=' && parent.right === cur.node
      || parent.type === 'SequenceExpression' && parent.expressions.at(-1) === cur.node
      || parent.type === 'BinaryExpression' && (parent.operator === '===' || parent.operator === '==' && isNullLiteralNode(parent.right))
        && parent.left === cur.node) continue;
    if (!SKIPPABLE_WRAPPER_TYPES.has(parent.type)
      && !((parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') && parent.object === cur.node)
      && !((parent.type === 'CallExpression' || parent.type === 'OptionalCallExpression')
        && (parent.callee === cur.node || parent.arguments?.[0] === cur.node
          && memberKeyName(parent.callee) === 'bind' && memberKeyName(parent.callee.object) === 'call'))) return false;
  }
  return false;
}

// A generated receiver is owned only with a matching pure extraction in its capture's
// expression. Babel also allocates initless `_refN` variables: the name and declaration
// alone cannot suppress their claims. Resolve the visible binding, including function
// locals, and require every write to belong to the same rendered expression.
function adoptedRefReceiverClaim(node, path, tests = null) {
  const receiver = unwrapRuntimeExpr(node);
  if (receiver?.type !== 'Identifier' || !ORPHAN_REF_PATTERN.test(receiver.name)) return false;
  // a `_refN` THIS pass minted is a sibling emission's memo, not an adopted prior verdict
  if (tests?.isOwnPassName?.(receiver.name)) return false;
  const binding = closestBindingVisibleAtUse(path.scope?.getBinding(receiver.name), path, {
    outer: hidden => hidden.scope?.parent?.getBinding(receiver.name),
  });
  const declaration = bindingDeclarationPath(binding);
  if (declaration?.node?.type !== 'VariableDeclarator' || declaration.node.init
    || declaration.node.id?.type !== 'Identifier' || declaration.parentPath?.node?.kind !== 'var') return false;
  // Every read of this binding shares the proof only while the tree is read-only.
  const answers = canonAnswerTable(adoptedRefReceiverClaim, [tests]);
  const known = answers?.get(binding);
  if (known !== undefined) return known;
  function answer(value) {
    answers?.set(binding, value);
    return value;
  }
  const writes = binding.constantViolations ?? [];
  let owned = false;
  for (let write of writes) {
    if (write.node?.type === 'Identifier') {
      const host = patternSlotHost(write.node, write)?.host;
      write = host && pathOfNode(write, host);
    }
    if (write?.node?.type === 'VariableDeclarator' && !write.node.init) continue;
    if (write?.node?.type !== 'AssignmentExpression' || write.node.operator !== '=') return answer(false);
    if (write.node.left?.type === 'ArrayPattern' && arrayCaptureHasPureExtraction(write, receiver.name, tests)) {
      owned = true;
      continue;
    }
    if (write.node.left?.type !== 'Identifier' || write.node.left.name !== receiver.name) return answer(false);
    let host = write;
    while (host.parentPath && (SKIPPABLE_WRAPPER_TYPES.has(host.parentPath.node?.type)
      || host.parentPath.node?.type === 'SequenceExpression'
      || host.parentPath.node?.type === 'BinaryExpression'
      || host.parentPath.node?.type === 'ConditionalExpression'
      || host.parentPath.node?.type === 'CallExpression'
      || host.parentPath.node?.type === 'MemberExpression'
      || host.parentPath.node?.type === 'OptionalCallExpression'
      || host.parentPath.node?.type === 'OptionalMemberExpression')) host = host.parentPath;
    if (!navHoldsMintedSeCall(host.node, host, tests ?? {}, receiver.name)) return answer(false);
    owned = true;
  }
  return answer(owned);
}

// A positional capture keeps a native neighbour beside an extracted instance slot.
// Its hole still evaluates the named receiver; the next extraction reads that same
// receiver through a pure import. A foreign array assignment alone proves nothing.
function arrayCaptureHasPureExtraction(write, name, tests) {
  const { left } = write.node;
  const right = unwrapRuntimeExpr(write.node.right);
  if (right?.type !== 'ArrayExpression' || right.elements.length !== left.elements.length
    || right.elements.some(node => node?.type === 'SpreadElement')
    || left.elements.every(node => node?.type !== 'Identifier' || node.name !== name)) return false;
  const { host, container, list } = patternExtractionContext(write);
  const index = list?.indexOf(host.node) ?? -1;
  if (index === -1) return false;
  const next = list[index + 1];
  const reads = next?.type === 'VariableDeclaration' ? next.declarations.map(decl => decl.init)
    : next?.type === 'ExpressionStatement' ? [next.expression] : [];
  const at = next && pathOfNode(container, next);
  if (!at) return false;
  for (const [i, slot] of left.elements.entries()) {
    const receiver = unwrapRuntimeExpr(right.elements[i]);
    if (slot || receiver?.type !== 'Identifier') continue;
    if (reads.some(node => navHoldsMintedSeCall(node, at, tests, receiver.name))) return true;
  }
  return false;
}

// the PATTERN default a prior pass substituted (`function f({ P } = _globalThis)` - the
// root swapped in place, the props deliberately left reading through it): a pass over our
// own output must not re-decide the pattern's claims - the ownership verdict already stood
function patternDefaultHoldsPureImport(path, tests, adapter) {
  const pattern = path.parentPath?.node;
  const wrapper = path.parentPath?.parentPath;
  if (pattern?.type !== 'ObjectPattern' || wrapper?.node?.type !== 'AssignmentPattern'
    || wrapper.node.left !== pattern) return false;
  const right = unwrapRuntimeExpr(wrapper.node.right);
  if (right?.type !== 'Identifier') return false;
  if (!pureDefaultImportBinding(path, right.name, tests)) return false;
  // A supplied argument can still need its own static even if the default is a full namespace.
  if (!FUNCTION_LIKE_NODE_TYPES.has(wrapper.parentPath?.node.type)) return true;
  const sites = adapter?.parameterCallSites?.(wrapper);
  return sites?.every(({ pairing, callPath, argIndex }) => !pairing.argsUnknown && !argumentOverridesSlot(
    pairing.args ?? [],
    argIndex,
    () => !!callPath.scope?.getBinding('undefined'),
    adapter.isMutatedStaticSlot,
  )) ?? false;
}

// a COMPUTED member whose key is a minted pure import (`[1, 2][_Symbol$iterator]` - the
// symbol read our pass left through its own binding): re-claiming it re-resolves the alias
// and upgrades the kept spelling (`_getIteratorMethod([1, 2])`) on a pass over our output
// ... except, for a MEMBER read (`readOfIteratorIsNotOurs`), the ITERATOR key: the iterator
// method's render is the helper itself, never the key spelling, so a read keyed by a prior
// pass's `symbol/iterator` import is a pattern key a LOWERING turned into a read (the babel
// sandwich lowers a kept `[_Symbol$iterator]: it` prop into `it = o[_Symbol$iterator]`) - and
// standing down left that read raw, undefined where the engine has no native iterator. the
// handler's own gates (`super`, a write target, an entry the targets do not need) answer the
// same way on every pass, so the fixpoint needs no census there. a PATTERN prop keeps the
// census: its spelling IS our render
function computedKeyIsMintedImport(node, path, tests, { readOfIteratorIsNotOurs = false, packages = null } = {}) {
  if (!node?.computed) return false;
  // a MemberExpression spells its key as `.property`, a destructure Property as `.key` -
  // and an SE-bearing key reads its VALUE from the sequence tail (`[(se, _Symbol$iterator)]`)
  let key = unwrapRuntimeExpr(node.property ?? node.key);
  while (key?.type === 'SequenceExpression') key = unwrapRuntimeExpr(key.expressions.at(-1));
  if (key?.type !== 'Identifier' || !pureDefaultImportBinding(path, key.name, tests)) return false;
  const source = defaultImportSourcesOf(rootProgramOf(path)).get(key.name);
  return !readOfIteratorIsNotOurs
    || (pureImportSourceEntry(source) !== 'symbol/iterator' && symbolKeyFromSource(source, packages) !== 'Symbol.iterator');
}

// the RENDERED GUARD spelling our collapse writes (`null == probe ? void 0 : _x.tail`):
// a receiver carrying one is our own prior output - a fresh claim over it re-upgrades a
// settled verdict (the same census family as `navHoldsMintedSeCall`, for the guard shape)
function navHoldsRenderedGuard(objectNode, path, tests, adapter = null) {
  const stack = [{ node: objectNode, scope: path.scope, readNode: path.node, followAliases: true, fromAlias: false }];
  const visited = new Set();
  while (stack.length) {
    const { node, scope, readNode, followAliases, fromAlias } = stack.pop();
    const cur = unwrapRuntimeExpr(node);
    if (!cur || typeof cur !== 'object' || !cur.type) continue;
    // A retained native read may sit behind lowered captures. Follow only the one
    // value already written at each capture; the terminal guard still owns the verdict.
    if (cur.type === 'Identifier' && adapter && followAliases) {
      const binding = adapter.getBinding({ scope, name: cur.name, path, read: cur });
      const declaration = bindingDeclaratorNode(binding);
      if (!declaration || visited.has(declaration)) continue;
      visited.add(declaration);
      const init = identifierDeclaratorInit(binding);
      if (init && !isReassignedBeyondDeclarator(binding) && initializerReachesRead({
        adapter,
        binding,
        declaratorNode: declaration,
        usagePath: path,
        usageNode: readNode,
      })) {
        stack.push({
          node: init,
          scope: aliasDeclScope(binding, scope),
          readNode: init,
          followAliases: unwrapRuntimeExpr(init)?.type === 'Identifier',
          fromAlias: true,
        });
        continue;
      }
      if (init) continue;
      const write = adapter.findTrustedAliasWrite?.(scope, cur.name, { requirePlacement: false });
      if (write?.operator === '=' && write.left?.type === 'Identifier' && write.left.name === cur.name
        && provablyPrecedes(write, readNode)
        && reassignmentDominatesUsage({ reassignmentNodes: [write], usagePath: path, usageNode: readNode })) {
        stack.push({
          node: write.right,
          scope: aliasDeclScope(binding, scope),
          readNode: write.right,
          followAliases: unwrapRuntimeExpr(write.right)?.type === 'Identifier',
          fromAlias: true,
        });
      }
      continue;
    }
    if (cur.type === 'ConditionalExpression') {
      const test = unwrapRuntimeExpr(cur.test);
      const consequent = unwrapRuntimeExpr(cur.consequent);
      const nullCompare = test?.type === 'BinaryExpression' && test.operator === '=='
        && (test.left?.value === null || test.right?.value === null
          || test.left?.type === 'NullLiteral' || test.right?.type === 'NullLiteral');
      const voidZeroArm = consequent?.type === 'UnaryExpression' && consequent.operator === 'void';
      if (nullCompare && voidZeroArm) {
        let leaf = unwrapRuntimeExpr(cur.alternate);
        // A captured realm guard settles only the imported value. An arbitrary
        // payload read after it still owns its instance claims on the later pass.
        if (fromAlias && leaf?.type !== 'Identifier') continue;
        while (leaf?.type === 'MemberExpression' || leaf?.type === 'OptionalMemberExpression') {
          leaf = unwrapRuntimeExpr(leaf.object);
        }
        if (leaf?.type === 'Identifier' && pureDefaultImportBinding(path, leaf.name, tests, scope)
          && (!adapter || adapter.getBinding({ scope, name: leaf.name, path })?.importSource
            === defaultImportSourcesOf(rootProgramOf(path)).get(leaf.name))) return true;
      }
      if (fromAlias) continue;
      stack.push(...[cur.test, cur.consequent, cur.alternate].map(child => ({ node: child, scope, readNode, followAliases, fromAlias })));
      continue;
    }
    if (fromAlias && cur.type !== 'SequenceExpression' && cur.type !== 'AssignmentExpression') continue;
    if (cur.type === 'MemberExpression' || cur.type === 'OptionalMemberExpression') {
      stack.push({ node: cur.object, scope, readNode, followAliases, fromAlias });
      if (cur.computed) stack.push({ node: cur.property, scope, readNode, followAliases, fromAlias });
      continue;
    }
    if (cur.type === 'SequenceExpression' || cur.type === 'TemplateLiteral') {
      const expressions = fromAlias ? [cur.expressions.at(-1)] : cur.expressions ?? [];
      for (const expression of expressions) stack.push({ node: expression, scope, readNode, followAliases, fromAlias });
      continue;
    }
    // a STORE hands the guard on as its value (`(held = null == probe ? void 0 : _x.tail).m`), the
    // same carrier the minted-SE census next door already walks: read without it, the receiver's
    // own render read as somebody else's spelling and the claim came back on the next pass
    if (cur.type === 'AssignmentExpression') {
      if (fromAlias && cur.operator !== '=') continue;
      stack.push({ node: cur.right, scope, readNode, followAliases, fromAlias });
      continue;
    }
    if (cur.type === 'LogicalExpression' || cur.type === 'BinaryExpression') {
      stack.push(
        { node: cur.left, scope, readNode, followAliases, fromAlias },
        { node: cur.right, scope, readNode, followAliases, fromAlias },
      );
    }
  }
  return false;
}

// An adopted memo belongs to a prior dispatch only when its first argument captures
// or reads that memo. A pure call in a sequence prefix or a computed key can be
// independent of the receiver's next operation.
function navHoldsMintedSeCall(objectNode, path, tests, capturedName) {
  const stack = [objectNode];
  while (stack.length) {
    const cur = unwrapRuntimeExpr(stack.pop());
    if (!cur || typeof cur !== 'object') continue;
    if (cur.type === 'MemberExpression' || cur.type === 'OptionalMemberExpression') {
      stack.push(cur.object);
      if (cur.computed) stack.push(cur.property);
      continue;
    }
    if (cur.type === 'SequenceExpression') {
      stack.push(...cur.expressions.slice(0, -1), cur.expressions.at(-1));
      continue;
    }
    // value-position composition the receiver may wear - the minted call can sit in any arm
    if (cur.type === 'ConditionalExpression') {
      stack.push(cur.test, cur.consequent, cur.alternate);
      continue;
    }
    if (cur.type === 'LogicalExpression' || cur.type === 'BinaryExpression') {
      stack.push(cur.left, cur.right);
      continue;
    }
    if (cur.type === 'AssignmentExpression') {
      stack.push(cur.right);
      continue;
    }
    if (cur.type === 'CallExpression' || cur.type === 'OptionalCallExpression') {
      let used = false;
      for (let [arg] = cur.arguments; arg; arg = receiverSpineChild(arg)) {
        if (arg.type === 'Identifier' && arg.name === capturedName
          || arg.type === 'AssignmentExpression' && arg.operator === '=' && arg.left?.name === capturedName) {
          used = true;
          break;
        }
      }
      stack.push(cur.callee);
      if (!used) continue;
      // the minted dispatch reads `_x(recv).call(recv, ...)` - the callee spells the import
      // one or two member hops in. an OPTIONAL dispatch (`_x(_ref = recv)?.call(_ref, ...)`) is the
      // same render, and babel spells its hops `Optional*` where estree flags a plain node: reading
      // one spelling alone made this census answer per LEG, re-claiming on pass 2 what pass 1 left
      let callee = unwrapRuntimeExpr(cur.callee);
      const invoke = callee;
      if (callee?.type === 'MemberExpression' || callee?.type === 'OptionalMemberExpression') {
        callee = unwrapRuntimeExpr(callee.object);
      }
      // Bundling may erase the import, but the dispatch still captures its first
      // argument and invokes the returned method with exactly that receiver.
      if (memberKeyName(invoke) === 'call'
        && callee?.type === 'CallExpression' && callee.callee?.type === 'Identifier'
        && callee.callee.name.startsWith('_')) {
        const capture = unwrapRuntimeExpr(callee.arguments[0]);
        const receiver = unwrapRuntimeExpr(cur.arguments[0]);
        const helper = path.scope?.getBinding(callee.callee.name);
        if (capture?.type === 'AssignmentExpression' && capture.operator === '='
          && capture.left?.type === 'Identifier' && receiver?.type === 'Identifier'
          && receiver.name === capture.left.name && (!helper || helper.kind !== 'param'
            && !isReassignedBeyondDeclarator(helper))) return true;
      }
      if (callee?.type === 'CallExpression' || callee?.type === 'OptionalCallExpression') {
        callee = unwrapRuntimeExpr(callee.callee);
      }
      if (callee?.type === 'Identifier' && pureDefaultImportBinding(path, callee.name, tests)) {
        const entry = pureImportEntryOf(path, callee.name, tests.packages);
        if (entry === 'get-iterator-method' || pureInstanceMethod(entry)) return true;
      }
    }
  }
  return false;
}

// the pure read a REBIND assigns, in EVERY spelling the overwrite channels write it: the instance
// dispatch CALL (`_flatMaybeArray(recv)`), the memoized defaulted guard composed around one
// (`(_refN = _atMaybeArray(recv)) === void 0 ? kept : _refN`), and the STATIC form, which is the
// import BINDING itself (`gb = _Map$groupBy`) - a value, with no call to recognize it by. a bare
// binding is the one spelling a user could plausibly write beside their own destructure, so it
// counts only where the entry names the PROP'S OWN key: an aliased map/group-by import beside
// `{ groupBy: gb }` is our overwrite, an array/from import beside it is somebody else's line.
// A null key checks an intervening rebind in the same run, not the selected property.
function rebindReadsOurPolyfill(node, stmt, tests, key) {
  const stack = [node];
  while (stack.length) {
    const expr = unwrapRuntimeExpr(stack.pop());
    if (!expr) continue;
    if (expr.type === 'ConditionalExpression') {
      stack.push(expr.test, expr.consequent, expr.alternate);
      continue;
    }
    if (expr.type === 'BinaryExpression') {
      stack.push(expr.left, expr.right);
      continue;
    }
    if (expr.type === 'AssignmentExpression') {
      stack.push(expr.right);
      continue;
    }
    if (expr.type === 'SequenceExpression') {
      stack.push(...expr.expressions);
      continue;
    }
    if (expr.type === 'CallExpression') {
      const callee = unwrapRuntimeExpr(expr.callee);
      if (callee?.type === 'Identifier' && pureDefaultImportBinding(stmt, callee.name, tests)) return true;
      continue;
    }
    if (expr.type !== 'Identifier') continue;
    if (!pureDefaultImportBinding(stmt, expr.name, tests)) continue;
    if (key === null) return true;
    if (typeof key !== 'string') continue;
    const target = pureEntryTarget(pureImportEntryOf(stmt, expr.name, tests.packages));
    if (target && (target.member ?? target.global) === key) return true;
  }
  return false;
}

// the OVERWRITE REBIND a prior pass appended after a kept-raw destructure
// (`({ y: { flat: m } } = obj);\nm = _flatMaybeArray(x);`): a re-transform of our own
// output must not claim the pattern's prop again - the rebind already owns the binding,
// and re-claiming appended one more rebind per pass. recognized by shape, ahead of the
// claim routes in both emitters: the ASSIGNMENT-form host statement's NEXT sibling, or
// the first statement after the function's directives, assigns
// the prop's LOCAL from a call whose callee is a DEFAULT import (or require binding) of
// the pure package - the spelling only our own overwrite channel writes there. a user
// hand-writing that exact sandwich forfeits the claim with it (the sentinel census's
// accepted adoption risk)
function overwriteRebindSibling(path, { localName, key, ...tests }) {
  if (typeof localName !== 'string') return false;
  const { host: stmt, container, list, parameter } = patternExtractionContext(path);
  if (!Array.isArray(list) || !parameter && stmt?.node?.type !== 'ExpressionStatement') return false;
  const index = parameter ? prologueEndIndex(list) - 1 : list.indexOf(stmt.node);
  if (!parameter && index === -1) return false;
  // a multi-prop pattern appends ONE rebind per claimed prop - scan the following RUN of
  // rebind-shaped statements, not just the first
  for (let at = index + 1; at < list.length; at++) {
    const assign = list[at]?.type === 'ExpressionStatement' ? list[at].expression : null;
    if (assign?.type !== 'AssignmentExpression' || assign.operator !== '='
      || assign.left?.type !== 'Identifier') return false;
    const assignPath = pathOfNode(container, assign);
    if (!assignPath || !rebindReadsOurPolyfill(assign.right, assignPath, tests, assign.left.name === localName ? key : null)) return false;
    if (assign.left.name === localName) return true;
  }
  return false;
}

// Pattern extractions land beside their statement, or at the start of the body when
// the pattern binds a parameter. A parameter is never a sibling in that body list.
function patternExtractionContext(path) {
  let host = path;
  while (host?.parentPath && !statementListOf(host.parentPath.node)) {
    if (host.parentPath.node?.params?.includes(host.node)) {
      const container = host.parentPath.get('body');
      return { host, container, list: statementListOf(container.node), parameter: true };
    }
    host = host.parentPath;
  }
  return { host, container: host?.parentPath, list: statementListOf(host?.parentPath?.node), parameter: false };
}

// a sentinel-valued prop a PRIOR pass printed (`{ key: _unusedN }`): ours outright, or an
// adopted name that still stands beside our extraction of THIS key. both dispatchers ask it
// ahead of every route
export function sentinelAlreadyProcessed(path, { node, meta, injector, adapter = null }) {
  const { value } = node;
  if (value?.type !== 'Identifier' || !injector.hasGeneratedUnusedName(value.name)) return false;
  return !injector.isAdoptedUnusedName(value.name) || extractionSibling(path, {
    key: typeof meta?.key === 'string' ? meta.key : consumableHopSlotName(node, { scope: path.scope, path, adapter }),
    symbolIterator: meta ? isSourcedSymbolIteratorMeta(meta)
      : !!adapter && node.computed && computedKeyWellKnownSymbolName({
        keyNode: node.key,
        scope: path.scope,
        path,
        adapter,
      }) === 'iterator',
    injector,
  });
}

// Imported pattern defaults and captures keep their already-served leaves in place.
// Their original keys and getters remain visitable without re-extracting the host.
export function patternAlreadyProcessed(pattern, injector, adapter) {
  if (pattern?.node?.type !== 'ObjectPattern' || !pattern.node.properties.length) return false;
  const props = pattern.get('properties');
  if (patternDefaultHoldsPureImport(props[0], ownOutputTests(injector), adapter)) return true;
  return props.every(path => {
    if (!isPropertyNode(path.node)) return false;
    const value = path.get('value');
    const slot = value.node.type === 'AssignmentPattern' ? value.get('left') : value;
    return slot.node.type === 'ObjectPattern' ? patternAlreadyProcessed(slot, injector, adapter)
      : sentinelAlreadyProcessed(path, { node: path.node, meta: null, injector, adapter });
  });
}

// an ADOPTED sentinel - a `_unusedN` the census found in the sentinel position of a source that
// already imports core-js (a re-parse of our own output, or a user file written against the
// pure imports) - is ours only where our extraction of THIS KEY stands with it: every rest
// rebuild leaves the extracted value in the same statement list, as a declarator init or an
// expression read through the key's pure-import binding, or a terminal return/throw value
// (`at = _atMaybeArray(_ref)`,
// `from = _Array$from`, a `for` head's `from = _Array$from, _unused = ...`; a nested proxy key
// names the NAMESPACE the import hangs off - `Array: _unused` beside `_Array$from`; a symbol
// iterator key reads through `get-iterator-method`). a user's unread alias in that position has
// no such sibling and keeps its rewrite - its importers may read it. reached through the census
// above, which both dispatchers ask ahead of EVERY route: without the skip a pass over our own
// output re-extracts the sentinel as a live binding and mints a fresh one, growing it per pass.
// Import deduplication follows the current flavor; prior-output recognition also reads source
// imports from another flavor. A shadow, erased import or rewritten require cannot stand in for it.
// A residual constructor uses the same proof against its immediately following static
// extraction; unrelated earlier or later imports cannot own that native receiver.
function extractionSibling(path, { key, symbolIterator, injector, receiver = null }) {
  const { host: p, container, list, parameter } = patternExtractionContext(path);
  if (!Array.isArray(list)) return false;
  const index = list.indexOf(p.node);
  if (receiver && (parameter || index === -1)) return false;
  function extractsKey(name) {
    const entry = injector?.getPureImport(name)?.entry ?? pureImportEntryOf(path, name, injector?.packages);
    if (!entry) return false;
    if (receiver) {
      const target = pureEntryTarget(entry);
      return !!target?.member && target.global === receiver;
    }
    const segments = entry.split('/');
    if (symbolIterator) return entry === 'get-iterator-method';
    if (typeof key !== 'string') return false;
    // ... and a PROXY GLOBAL key names the REALM every pure import in the list hangs off, not a
    // member of anything: our render of a dropped realm hop keeps that key beside the extraction the
    // drop enabled, and the extraction reads the member two levels down (`{ [(eff(), 'self')]:
    // _unused }` beside `_Array$from`). Asking the entry to name the hop leaves the sentinel
    // unrecognised, and the next pass re-extracts it as a live binding
    if (POSSIBLE_GLOBAL_OBJECTS.has(key)) return true;
    return kebabToCamel(segments.at(-1)).toLowerCase() === key.toLowerCase()
      || (segments.length > 1 && entryToGlobalHint(segments[0]) === key);
  }
  function readsPureImport(expr) {
    // the DEFAULTED extraction guards read the import through their composition -
    // `_X === void 0 ? fb : _X` and the memoized `(_ref = _X(recv)) === void 0 ? fb : _ref`
    // spellings included: the sentinel beside them is as processed as the plain read's
    const stack = [expr];
    while (stack.length) {
      const e = unwrapRuntimeExpr(stack.pop());
      if (!e) continue;
      switch (e.type) {
        case 'ConditionalExpression': stack.push(e.test, e.alternate, e.consequent); continue;
        case 'ObjectExpression': {
          // A namespace publishes each scalar through a pattern in its original
          // export declaration. Only its single value slot can corroborate this sentinel.
          const [slot] = e.properties;
          if (p.parentPath?.node.type === 'TSModuleBlock' && e.properties.length === 1
            && isPropertyNode(slot) && !slot.computed && foldedPropertyKeyName(slot) === 'value') stack.push(slot.value);
          continue;
        }
        case 'BinaryExpression': stack.push(e.left, e.right); continue;
        case 'AssignmentExpression': stack.push(e.right); continue;
        case 'UnaryExpression':
        case 'AwaitExpression':
        case 'YieldExpression': stack.push(e.argument); continue;
        case 'SequenceExpression': stack.push(...e.expressions); continue;
      }
      // The iterator helper yields the slot value only when called; statics are values themselves.
      if (symbolIterator && e.type !== 'CallExpression') continue;
      const callee = e.type === 'CallExpression' ? unwrapRuntimeExpr(e.callee) : e;
      if (callee?.type === 'Identifier' && extractsKey(callee.name)) {
        const source = pathOfNode(container, callee);
        if (!source) continue;
        const binding = closestBindingVisibleAtUse(source.scope?.getBinding(callee.name), source, {
          outer: hidden => hidden.scope?.parent?.getBinding(callee.name),
        });
        if (binding && (isReassignedBeyondDeclarator(binding)
          || aliasDeclScope(binding, source.scope)?.path?.node !== rootProgramOf(path))) continue;
        return true;
      }
    }
    return false;
  }
  function * inits(stmt) {
    const node = stmt?.type === 'ExportNamedDeclaration' ? stmt.declaration : stmt;
    switch (node?.type) {
      case 'ReturnStatement':
      case 'ThrowStatement':
        yield node.argument;
        break;
      case 'VariableDeclaration':
        for (const d of node.declarations) {
          yield d.init;
          if (stmt.type !== 'ExportNamedDeclaration' || p.parentPath?.node.type !== 'TSModuleBlock') continue;
          const defaults = [];
          walkAstNodes({ root: d.id, visit(item) { if (item.type === 'AssignmentPattern') defaults.push(item.right); } });
          yield * defaults;
        }
        break;
      case 'ForStatement':
        yield * inits(node.init);
        yield * inits(node.body);
        break;
      // bodyless single-statement slots host the pair too (`if (1) var { k: _unusedN } = R,
      // a = _X(_ref);` - the whole pair is ONE declaration in the slot)
      case 'IfStatement':
        yield * inits(node.consequent);
        if (node.alternate) yield * inits(node.alternate);
        break;
      case 'WhileStatement':
      case 'DoWhileStatement':
      case 'ForInStatement':
      case 'ForOfStatement':
      case 'LabeledStatement':
        yield * inits(node.body);
        break;
      case 'ExpressionStatement':
        yield node.expression;
        break;
    }
  }
  // Expression-position drains put the extraction before the residual in its own
  // sequence. Its outer host (call argument, loop test, literal, ...) is irrelevant.
  if (!receiver) for (let cur = path; cur && cur !== p; cur = cur.parentPath) {
    const sequence = cur.parentPath?.node;
    if (sequence?.type !== 'SequenceExpression') continue;
    const at = sequence.expressions.indexOf(cur.node);
    for (let i = 0; i < at; i++) if (readsPureImport(sequence.expressions[i])) return true;
    // A nested exclusion can precede its static write in the same assignment,
    // with computed key effects in between.
    const store = unwrapRuntimeExpr(cur.node);
    if (store.type !== 'AssignmentExpression' || store !== destructurePatternHostPath(path)?.node) continue;
    for (let i = at + 1; i < sequence.expressions.length; i++) {
      const write = unwrapRuntimeExpr(sequence.expressions[i]);
      if (write.type === 'AssignmentExpression' && write.operator === '=' && readsPureImport(write.right)) return true;
    }
  }
  const siblings = receiver ? list.slice(index + 1, index + 2) : list;
  for (const stmt of siblings) for (const init of inits(stmt)) if (init && readsPureImport(init)) return true;
  return false;
}

// A proven realm guard, a short-circuiting && with an imported result, or an
// adopted receiver memo already settles the source of the pattern. Other selecting
// receivers can still contain a native constructor requiring a separate import.
function ownRenderedPatternReceiver(path, tests) {
  // the climb stops at the FIRST host that holds a value - a default pairing the pattern is one
  // (`function ({ map } = nul || _Iterator.prototype)`), and walking past it reaches the function,
  // which holds nothing the pattern reads
  let from = path;
  let host = path.parentPath;
  while (host && PATTERN_CHAIN_TYPES.has(host.node?.type)
    && !(host.node.type === 'AssignmentPattern' && host.node.left === from.node)) {
    from = host;
    host = host.parentPath;
  }
  const slot = destructureReceiverSlot(host?.node);
  const receiver = slot ? unwrapRuntimeExpr(host.node[slot]) : null;
  if (adoptedRefReceiverClaim(receiver, path, tests)) return true;
  // The iterator-method extraction deliberately leaves its native function slots.
  // A reparse must not turn those slots into a second instance extraction.
  if (receiver?.type === 'CallExpression' && !receiver.optional && receiver.arguments.length === 1
    && receiver.arguments[0].type !== 'SpreadElement' && receiver.callee.type === 'Identifier'
    && pureImportEntryOf(path, receiver.callee.name, tests?.packages) === 'get-iterator-method'
    && pureDefaultImportBinding(path, receiver.callee.name, tests)) return true;
  if (receiver?.type === 'LogicalExpression' && receiver.operator === '&&') {
    const name = pureImportRootName(receiver.right);
    return name !== null && pureDefaultImportBinding(path, name, tests);
  }
  return receiver?.type === 'ConditionalExpression' && ownGuardRenderShape(receiver, path, tests);
}

// the name an arm bottoms out on, through the plain member hops our renders spell over an import
// (`_Iterator.prototype`); a computed hop or any other shape names nothing
function pureImportRootName(node) {
  let cur = unwrapRuntimeExpr(node);
  while (cur?.type === 'MemberExpression' && !cur.computed) cur = unwrapRuntimeExpr(cur.object);
  return cur?.type === 'Identifier' ? cur.name : null;
}

// A direct static import is defined, as is a destructured slot proved to contain it.
// A dispatcher can return undefined, so its fallback still has live claims of its own.
function ownDefaultedGuardFallbackClaim(path, tests, adapter) {
  function guardReadsPureImport(testNode) {
    const test = unwrapRuntimeExpr(testNode);
    if (test?.type !== 'BinaryExpression' || test.operator !== '===') return false;
    const right = unwrapRuntimeExpr(test.right);
    if (right?.type !== 'UnaryExpression' || right.operator !== 'void') return false;
    const read = unwrapRuntimeExpr(test.left);
    return read?.type === 'Identifier' && pureDefaultImportBinding(path, read.name, tests)
      && !!pureEntryTarget(pureImportEntryOf(path, read.name, tests.packages));
  }
  for (let cur = path, up = cur.parentPath; up?.node; cur = up, up = up.parentPath) {
    const parent = up.node;
    if (parent.type === 'ConditionalExpression' && parent.consequent === cur.node
      && guardReadsPureImport(parent.test)) return true;
    if (parent.type === 'AssignmentPattern' && parent.right === cur.node
      && isPropertyNode(up.parentPath?.node)
      && patternSlotHoldsPureImport(up.parentPath, tests, adapter, { defined: true })) return true;
    // the climb stays inside the expression the arm hosts
    if (typeof parent.type !== 'string' || parent.type.endsWith('Statement')
      || parent.type.endsWith('Declaration')) return false;
  }
  return false;
}

// A rendered null guard owns the alternate only along the same imported receiver spine.
// A served static in the alternate also owns its matching constructor probe, including when a
// lowered optional chain wraps the probe in guard conditionals read through their defined branch.
// Replacing it with an always-defined constructor changes the test and any assignment capturing it.
// Effects inside the probe stay live.
function ownRenderedGuardClaim(path, tests, adapter = null) {
  let probeSpine = true;
  const guardCtx = adapter ? { adapter, scope: path.scope, path } : null;
  for (let cur = path, up = cur.parentPath; up?.node; cur = up, up = up.parentPath) {
    const parent = up.node;
    if (parent.type === 'ConditionalExpression') {
      const test = unwrapRuntimeExpr(parent.test);
      const consequent = unwrapRuntimeExpr(parent.consequent);
      const left = test?.type === 'BinaryExpression' && test.operator === '==' ? unwrapRuntimeExpr(test.left) : null;
      const right = left ? unwrapRuntimeExpr(test.right) : null;
      if ((isNullLiteralNode(left) || isNullLiteralNode(right))
        && consequent?.type === 'UnaryExpression' && consequent.operator === 'void') {
        let leaf = isNullLiteralNode(left) ? right : left;
        if (parent.alternate === cur.node) {
          while (leaf?.type === 'MemberExpression' || leaf?.type === 'OptionalMemberExpression') {
            leaf = unwrapRuntimeExpr(leaf.object);
          }
          const root = pureImportRootName(parent.alternate);
          if (probeSpine && leaf?.type === 'Identifier' && root === leaf.name
            && pureDefaultImportBinding(path, root, tests)) return true;
        } else if (probeSpine && parent.test === cur.node) {
          let probe = unwrapRuntimeExpr(peelChainRootValue(leaf));
          while (probe?.type === 'ConditionalExpression') {
            probe = unwrapRuntimeExpr(peelChainRootValue(definedBranchOfGuardConditional(probe, guardCtx)));
          }
          let served = peelReceiverSequenceTail(parent.alternate);
          if (served?.type === 'CallExpression') served = unwrapRuntimeExpr(served.callee);
          if (served?.type === 'Identifier' && pureDefaultImportBinding(path, served.name, tests)
            && (probe?.type === 'MemberExpression' || probe?.type === 'OptionalMemberExpression')
            && pureEntryTarget(pureImportEntryOf(path, served.name, tests.packages))?.global === memberKeyName(probe)) return true;
        }
      }
    }
    probeSpine &&= SKIPPABLE_WRAPPER_TYPES.has(parent.type)
      || (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') && parent.object === cur.node
      || parent.type === 'AssignmentExpression' && parent.operator === '=' && parent.right === cur.node
      || parent.type === 'SequenceExpression' && parent.expressions.at(-1) === cur.node
      || parent.type === 'ConditionalExpression'
        && unwrapRuntimeExpr(definedBranchOfGuardConditional(parent, guardCtx)) === unwrapRuntimeExpr(cur.node)
      || parent.type === 'BinaryExpression';
    if (typeof parent.type !== 'string' || parent.type.endsWith('Statement')
      || parent.type.endsWith('Declaration')) return false;
  }
  return false;
}

// Recognize the legacy logical-patch render before adding another dispatch. Its RHS
// already starts with a prior-pass pure read; the retained source operator alone cannot
// distinguish it from a fresh patch. New output has an ordinary conditional assignment.
// The source finder supplies the host through target wrappers; import provenance, not
// the callee's spelling, identifies a prior pass.
export function ownEmittedLogicalPatch(path, { host, operator }, tests) {
  const right = unwrapRuntimeExpr(host.right);
  if (right?.type !== 'LogicalExpression' || right.operator !== operator) return false;
  const call = unwrapRuntimeExpr(right.left);
  const source = unwrapRuntimeExpr(path.node.object);
  const receiver = unwrapRuntimeExpr(call?.arguments?.[0]);
  if (call?.type !== 'CallExpression' || call.callee?.type !== 'Identifier' || call.arguments.length !== 1
    || source?.type !== 'Identifier' || receiver?.type !== 'Identifier' || receiver.name !== source.name) return false;
  const entry = pureImportEntryOf(path, call.callee.name, tests.packages);
  const key = memberKeyName(path.node);
  return !!key && pureInstanceMethod(entry) === key && pureDefaultImportBinding(path, call.callee.name, tests);
}

// A reanchored residual reads the original constructor for its unserved keys;
// the immediately following static extraction proves which constructor was served.
// A rendered realm guard also settles that receiver, while its payload keeps independent leaf claims.
// Replacing that residual receiver would discard user properties of the original.
function ownResidualReceiverClaim(path, tests, adapter) {
  let value = path;
  while (SKIPPABLE_WRAPPER_TYPES.has(value.parentPath?.node?.type)) value = value.parentPath;
  const host = value.parentPath?.node;
  const pattern = host?.type === 'VariableDeclarator' && host.init === value.node ? host.id
    : host?.type === 'AssignmentExpression' && host.operator === '=' && host.right === value.node ? host.left : null;
  const receiver = memberKeyName(path.node);
  return pattern?.type === 'ObjectPattern' && !!receiver
    && (navHoldsRenderedGuard(path.node, path, tests, adapter) || extractionSibling(path, { receiver }));
}

// A later pass must keep both the realm member and a static read off it native.
function nativeStaticSourceOwner(read, path, tests) {
  const base = unwrapRuntimeExpr(read?.object);
  if (base?.operator !== '||' || base.right?.type !== 'ObjectExpression' || base.right.properties.length) {
    return base && servedArmEntry(base, path, tests) === 'global-this' ? 'globalThis' : null;
  }
  const owner = unwrapRuntimeExpr(base.left);
  if (owner?.type === 'MemberExpression') {
    const object = unwrapRuntimeExpr(owner.object);
    return object && servedArmEntry(object, path, tests) === 'global-this' ? memberKeyName(owner) ?? null : null;
  }
  return null;
}

function captureCoversOwner(capturedOwner, owner, key) {
  return Boolean(capturedOwner && owner)
    && (capturedOwner === owner || inheritedStaticOwner(owner, key) === capturedOwner);
}

function sameStaticReceiver(a, b) {
  a = unwrapRuntimeExpr(a);
  b = unwrapRuntimeExpr(b);
  return !!a && a.type === b?.type && (a.type === 'ThisExpression' || a.type === 'Super' || a.type === 'Identifier' && a.name === b.name);
}

function isNativeStaticCaptureInit(read, path, tests) {
  let at = peelParenAndTSSlotPath(path).parentPath;
  if (at?.node.type === 'ArrayExpression' && at.node.elements.length === 1) {
    const next = peelParenAndTSSlotPath(at).parentPath;
    if (next?.node.operator !== '||') return false;
    at = peelParenAndTSSlotPath(next).parentPath;
  }
  const store = at?.node;
  const target = store?.type === 'VariableDeclarator' ? store.id : store?.operator === '=' && store.left;
  const owner = target?.type === 'Identifier' && staticCaptureName(target, memberKeyName(read))
    ? nativeStaticSourceOwner(read, path, tests) : null;
  return Boolean(owner && target.name.startsWith(`_native${ owner }$`));
}

// A prior pass declares the capture from the matching pure realm import. In
// cyclic modules its initializer keeps the first read in a one-element array.
function boundNativeStaticCaptureOwner(name, key, path, tests) {
  if (!name) return null;
  if (tests.isOwnPassName?.(name)) return '*';
  const binding = path.scope?.getBinding(name);
  if (!binding) return null;
  const init = identifierDeclaratorInit(binding);
  const read = init?.operator === '||' && init.left?.name === name ? init.right?.elements?.[0] : init;
  const owner = read && memberKeyName(read) === key && nativeStaticSourceOwner(read, bindingDeclarationPath(binding) ?? path, tests);
  return owner && name.startsWith(`_native${ owner }$`) ? owner : null;
}

function originalStaticRead(node, path, tests) {
  const at = path.parentPath;
  if (at?.node.operator === '===' && at.node.left === node) {
    const key = memberKeyName(node);
    const owner = boundNativeStaticCaptureOwner(testsOriginalStatic(at.node, key), key, path, tests);
    return Boolean(owner);
  }
  if (isNativeStaticCaptureInit(node, path, tests)) return true;
  return originalStaticFallback(peelParenAndTSSlotPath(path).parentPath, node, tests);
}

// The captured constructor is native even when this build substitutes ordinary reads.
// Keep the empty fallback for targets that have no such constructor.
export function originalStaticFallback(path, node, tests) {
  if (path?.node.operator !== '||' || unwrapRuntimeExpr(path.node.left) !== node
    || path.node.right.type !== 'ObjectExpression' || path.node.right.properties.length) return false;
  const outer = peelParenAndTSSlotPath(path).parentPath;
  return outer?.node.type === 'MemberExpression' && unwrapRuntimeExpr(outer.node.object) === path.node
    && isNativeStaticCaptureInit(outer.node, outer, tests);
}

// The served arm may call a hoisted require loader before the importing module's body.
function servedArmEntry(consequent, path, tests) {
  const { name } = consequent;
  if (consequent.type === 'Identifier') {
    const entry = tests.mintedEntry?.(name)
      || (pureDefaultImportBinding(path, name, tests) && pureImportEntryOf(path, name, tests.packages));
    if (entry) return entry;
    const binding = path.scope?.getBinding(name);
    if (!binding || isReassignedBeyondDeclarator(binding)) return null;
    path = bindingDeclarationPath(binding) ?? path;
    consequent = identifierDeclaratorInit(binding);
  }
  return pureImportSourceEntry(pureImportSubpath(hoistedRequireSource(consequent, { scope: path.scope, path }), tests.packages));
}

// Keep the comparison and the live arm of a prior pass's global read. The store
// may now call a hoisted require loader, so its original census need not survive.
export function ownRepeatedGlobalRead(meta, path, tests) {
  const key = meta.kind === 'global' ? meta.name : POSSIBLE_GLOBAL_OBJECTS.has(meta.object) && meta.key;
  if (!key) return false;
  let current = peelParenAndTSSlotPath(path);
  const store = current.parentPath;
  const memo = store?.node.operator === '=' && store.node.right === current.node && store.node.left;
  if (memo?.type === 'Identifier') current = peelParenAndTSSlotPath(store);
  let choice = current.parentPath;
  const parent = choice?.node;
  let beforeRestore;
  if (memo && parent?.operator === '===' && parent.left === current.node && servedArmEntry(parent.right, path, tests) === 'global-this') {
    const test = peelParenAndTSSlotPath(choice).parentPath;
    if (test?.node.operator !== '||' || test.node.right !== parent) return false;
    choice = peelParenAndTSSlotPath(test).parentPath;
    if (choice?.node.test !== test.node) return false;
    beforeRestore = test.node.left;
  } else if (parent?.left === current.node && testsOriginalStatic(parent, key)) {
    choice = peelParenAndTSSlotPath(choice);
    if (choice.parentPath?.node.type === 'SequenceExpression') choice = peelParenAndTSSlotPath(choice.parentPath);
    choice = choice.parentPath;
  } else if (parent?.alternate !== current.node) return false;
  if (choice?.node.type !== 'ConditionalExpression') return false;
  const test = beforeRestore ?? choice.node.test;
  if (!(testsStaticWriteFlag(test, 'globalThis', key) || testsOriginalStatic(test, key))) return false;
  if (memo && choice.node.alternate.name !== memo.name) return false;
  const initial = choice.node.consequent;
  // An optional receiver keeps its chain around an object containing the selected slot.
  const prop = initial.type === 'ObjectExpression' && initial.properties.length === 1 && initial.properties[0];
  const served = entryToGlobalHint(servedArmEntry(prop && foldedPropertyKeyName(prop) === key ? prop.value : initial, path, tests));
  if (served === key) return true;
  if (!POSSIBLE_GLOBAL_OBJECTS.has(key)) return false;
  if (served === 'globalThis') return true;
  // The initial realm may keep native siblings beside a nested served slot.
  return !!nativeMirrorSlots(initial, path, tests);
}

function comparedStaticAlternateMatches(node, methodName) {
  for (let cur = unwrapRuntimeExpr(node); cur;) {
    const base = sealedBindBase(cur);
    if (base) {
      cur = base;
      continue;
    }
    if (cur.type === 'Identifier') return cur.name === methodName;
    // An observed argument must run even when the selected method is absent.
    if (cur.type === 'LogicalExpression' && cur.operator === '||' && cur.right?.value === 0) {
      cur = unwrapRuntimeExpr(cur.left);
      continue;
    }
    if (cur.type === 'UnaryExpression' && cur.operator === 'delete') {
      cur = unwrapRuntimeExpr(cur.argument);
      continue;
    }
    if (cur.type === 'CallExpression' || cur.type === 'OptionalCallExpression') {
      const bound = memberKeyName(cur.callee) === 'bind' && memberKeyName(cur.callee.object) === 'call' && cur.arguments?.[0];
      cur = unwrapRuntimeExpr(bound || cur.callee);
      continue;
    }
    if (cur.type === 'MemberExpression' || cur.type === 'OptionalMemberExpression') {
      cur = unwrapRuntimeExpr(cur.object);
      continue;
    }
    return cur.type === 'ConditionalExpression' && cur.alternate?.type === 'Identifier' && cur.alternate.name === methodName;
  }
  return false;
}

// The actual method in a rendered selection is already served by the matching pure import.
function comparedStaticRead(node, path, tests) {
  const parent = path.parentPath;
  const host = parent?.node;
  if (host?.operator !== '=' || host.left.type !== 'Identifier') return false;
  const compare = peelParenAndTSSlotPath(parent).parentPath;
  const test = compare?.node;
  if (test?.operator !== '===' || unwrapRuntimeExpr(test.left) !== host) return false;
  let branch = peelParenAndTSSlotPath(compare).parentPath;
  let capturedOwner = null;
  const key = memberKeyName(node);
  const receiver = unwrapRuntimeExpr(node.object);
  if (test.right.operator === 'void') {
    const match = unwrapRuntimeExpr(branch?.node.alternate);
    if (match?.operator !== '===' || match.left.name !== host.left.name
      || receiver?.type !== 'ThisExpression') return false;
    branch = peelParenAndTSSlotPath(branch).parentPath;
  } else {
    capturedOwner = boundNativeStaticCaptureOwner(testsOriginalStatic(test, key), key, path, tests);
    if (!capturedOwner) return false;
    let curTest = test;
    while (branch?.node?.operator === '&&' && unwrapRuntimeExpr(branch.node.left) === curTest) {
      curTest = branch.node;
      branch = peelParenAndTSSlotPath(branch).parentPath;
    }
    if (branch?.node?.type === 'SequenceExpression' && branch.node.expressions.at(-1) === curTest) {
      branch = peelParenAndTSSlotPath(branch).parentPath;
    }
  }
  const choice = branch?.node;
  if (choice?.type !== 'ConditionalExpression' || !comparedStaticAlternateMatches(choice.alternate, host.left.name)) return false;
  for (let consequent = sealedBindBase(choice.consequent) ?? unwrapRuntimeExpr(choice.consequent); consequent;) {
    const entry = servedArmEntry(consequent, path, tests);
    if (entry) {
      const target = pureEntryTarget(entry);
      return target?.member === key && (!capturedOwner || capturedOwner === '*' || captureCoversOwner(capturedOwner, target.global, key));
    }
    if (consequent.type === 'CallExpression' || consequent.type === 'OptionalCallExpression'
      || consequent.type === 'MemberExpression' || consequent.type === 'OptionalMemberExpression'
      || consequent.type === 'UnaryExpression' && consequent.operator === 'delete') {
      consequent = unwrapRuntimeExpr(consequent.callee ?? consequent.object ?? consequent.argument);
    } else break;
  }
  return false;
}

// The own-property branch of `!_Object$hasOwn(owner, key) ? ((_ref = owner.key) === _native ? _pure : _ref) : owner.key`.
function ownStaticFallbackAlternate(node, path, tests) {
  const choice = peelParenAndTSSlotPath(path).parentPath?.node;
  if (choice?.type !== 'ConditionalExpression' || unwrapRuntimeExpr(choice.alternate) !== node) return false;
  const key = memberKeyName(node);
  const test = unwrapRuntimeExpr(choice.test);
  if (!key || test?.operator !== '!') return false;
  const call = unwrapRuntimeExpr(test.argument);
  if (call?.type !== 'CallExpression' || call.arguments.length !== 2 || call.arguments[1]?.value !== key
    || !sameStaticReceiver(call.arguments[0], node.object)
    || servedArmEntry(unwrapRuntimeExpr(call.callee), path, tests) !== 'object/has-own') return false;
  const inner = unwrapRuntimeExpr(choice.consequent);
  const target = inner?.type === 'ConditionalExpression'
    ? pureEntryTarget(servedArmEntry(inner.consequent, path, tests) || null) : null;
  if (target?.member !== key) return false;
  let innerTest = unwrapRuntimeExpr(inner.test);
  if (innerTest?.type === 'SequenceExpression') innerTest = unwrapRuntimeExpr(innerTest.expressions.at(-1));
  while (innerTest?.operator === '&&') innerTest = unwrapRuntimeExpr(innerTest.left);
  if (innerTest?.type === 'SequenceExpression') innerTest = unwrapRuntimeExpr(innerTest.expressions.at(-1));
  const innerLeft = innerTest?.operator === '===' ? unwrapRuntimeExpr(innerTest.left) : null;
  const innerRead = innerLeft?.type === 'AssignmentExpression' && innerLeft.operator === '='
    ? unwrapRuntimeExpr(innerLeft.right) : innerLeft;
  if (innerRead?.type !== 'MemberExpression' || memberKeyName(innerRead) !== key
    || !sameStaticReceiver(innerRead.object, node.object)) return false;
  const owner = boundNativeStaticCaptureOwner(testsOriginalStatic(innerTest, key), key, path, tests);
  return owner === '*' || captureCoversOwner(owner, target.global, key);
}

// the member funnel: every nav-position census in one gate, ahead of both emitters' member
// claim routes. `node` is the MemberExpression, `metaPath` its path. The producer's
// placement keeps arbitrary instance payloads live beneath a prior realm guard.
export function ownEmittedNavClaim(node, metaPath, tests, adapter = null, meta = null) {
  const root = tests.programMayHoldOwnOutput ? rootProgramOf(metaPath) : null;
  const mayHoldPending = !root || tests.programMayHoldOwnOutput(root, true);
  const parent = metaPath.parentPath?.node;
  if (mayHoldPending && (parent?.right === node && comparedStaticRead(node, metaPath, tests)
    || ownStaticFallbackAlternate(node, metaPath, tests)
    || originalStaticRead(node, metaPath, tests))) return true;
  if (root && !tests.programMayHoldOwnOutput(root)) {
    return tests.scopeMayHoldOwnMemo?.(metaPath.scope) && adoptedRefReceiverClaim(node.object, metaPath, tests)
      || mayHoldPending
        && (guardedAliasAlternateRead(metaPath, tests, meta?.key)
          || !nodeCarriesSourceSpan(node) && ownStaticWriteReceiver(node, metaPath, tests));
  }
  return guardedAliasAlternateRead(metaPath, tests, meta?.key)
    || ownStaticWriteReceiver(node, metaPath, tests)
    || computedKeyIsMintedImport(node, metaPath, tests, { readOfIteratorIsNotOurs: true, packages: adapter?.packages })
    || adoptedRefReceiverClaim(node.object, metaPath, tests)
    || ownDefaultedGuardFallbackClaim(metaPath, tests, adapter)
    || ownRenderedGuardClaim(metaPath, tests, adapter)
    || ownNativeMirrorRead(metaPath, tests)
    || ownResidualReceiverClaim(metaPath, tests, adapter)
    || ((meta?.placement !== 'prototype' || hasOwnStaticDefinition(meta.guardedAliasHint, meta.key))
      && navHoldsRenderedGuard(node.object, metaPath, tests, adapter));
}

// A mixed mirror serves some slots and deliberately reads the others natively.
// Its lazy spelling is a one-argument, one-return IIFE; a getter reads only that
// captured receiver. Literal realm mirrors use the same key on an imported realm.
// Pair all keys once per read-only question, scoped to the import proof and capture.
function nativeMirrorSlots(literal, path, tests, capture = null) {
  if (literal?.type !== 'ObjectExpression') return null;
  const answers = canonAnswerTable(nativeMirrorSlots, [tests, capture, path.scope]);
  const known = answers?.get(literal);
  if (known !== undefined) return known;
  function answer(keys) {
    answers?.set(literal, keys);
    return keys;
  }
  let served = false;
  const native = new Set();
  for (const prop of literal.properties) {
    const name = foldedPropertyKeyName(prop);
    if (name === null) return answer(null);
    const getter = prop.type === 'ObjectMethod' && prop.kind === 'get' ? prop : prop.kind === 'get' ? prop.value : null;
    const value = unwrapRuntimeExpr(getter ? singleReturnBodyExpression(getter.body) : prop.value);
    const at = value && (pathOfNode(path, value) ?? path);
    if (!getter && value && (servedArmEntry(value, at, tests) || nativeMirrorSlots(value, at, tests, capture))) {
      served = true;
      continue;
    }
    if (getter && (getter.params.length || getter.async || getter.generator || getter.body.body.length !== 1)) return answer(null);
    if (value?.type !== 'MemberExpression' || value.optional || memberKeyName(value) !== name) return answer(null);
    const receiver = unwrapRuntimeExpr(value.object);
    if (receiver?.type !== 'Identifier') return answer(null);
    if (capture ? receiver.name !== capture : !pureDefaultImportBinding(at, receiver.name, tests)
      || !POSSIBLE_GLOBAL_OBJECTS.has(entryToGlobalHint(pureImportEntryOf(at, receiver.name, tests?.packages)))) return answer(null);
    native.add(name);
  }
  return answer(served ? native : null);
}

// A native getter inside the lazy mirror remains native on subsequent passes too.
function ownNativeMirrorRead(path, tests) {
  let read = path;
  while (SKIPPABLE_WRAPPER_TYPES.has(read.parentPath?.node?.type)) read = read.parentPath;
  if (read.parentPath?.node?.type !== 'ReturnStatement' || read.parentPath.node.argument !== read.node) return false;
  for (let cur = read.parentPath; cur?.node; cur = cur.parentPath) {
    const fn = cur.node;
    if (!FUNCTION_LIKE_NODE_TYPES.has(fn.type)) continue;
    const literal = singleReturnBodyExpression(fn.body);
    if (fn.body.type !== 'BlockStatement' || literal?.type !== 'ObjectExpression' || fn.async || fn.generator || fn.params.length !== 1
      || fn.params[0].type !== 'Identifier' || fn.body.body.length !== 1) continue;
    let call = cur.parentPath;
    while (SKIPPABLE_WRAPPER_TYPES.has(call?.node?.type)) call = call.parentPath;
    if (call?.node?.type !== 'CallExpression' || unwrapRuntimeExpr(call.node.callee) !== fn
      || call.node.arguments.length !== 1 || call.node.arguments[0].type === 'SpreadElement') return false;
    return !!nativeMirrorSlots(literal, call, tests, fn.params[0].name)?.has(memberKeyName(path.node));
  }
  return false;
}

// A mapped iterator's first step carries the exact literal its callback serves at index zero.
// Require the adjacent map/next declarations and imported helpers; arbitrary iterator values,
// later steps and user callbacks retain their own claims. The caller still proves each literal slot.
function mappedIteratorPatternSource(receiver, path, tests) {
  const value = unwrapRuntimeExpr(receiver);
  if (value?.type !== 'ConditionalExpression') return null;
  const done = unwrapRuntimeExpr(value.test);
  const yielded = unwrapRuntimeExpr(value.alternate);
  const empty = unwrapRuntimeExpr(value.consequent);
  if (memberKeyName(done) !== 'done' || done.optional || done.object.type !== 'Identifier'
    || memberKeyName(yielded) !== 'value' || yielded.optional || yielded.object.type !== 'Identifier'
    || yielded.object.name !== done.object.name || empty?.type !== 'UnaryExpression' || empty.operator !== 'void') return null;
  const { host, list, parameter } = patternExtractionContext(path);
  const at = list?.indexOf(host?.node) ?? -1;
  const declaration = unwrapExportedDeclaration(host?.node);
  if (parameter || at < 2 || declaration?.type !== 'VariableDeclaration' || declaration.declarations.length !== 1
    || unwrapRuntimeExpr(declaration.declarations[0].init) !== value) return null;
  const stepStatement = list[at - 1];
  const mapStatement = list[at - 2];
  const step = stepStatement.type === 'VariableDeclaration' && stepStatement.declarations.length === 1
    && stepStatement.declarations[0];
  const mapped = mapStatement.type === 'VariableDeclaration' && mapStatement.declarations.length === 1
    && mapStatement.declarations[0];
  if (step?.id?.type !== 'Identifier' || step.id.name !== done.object.name || mapped?.id?.type !== 'Identifier'
    || identifierDeclaratorInit(path.scope?.getBinding(step.id.name)) !== step.init
    || identifierDeclaratorInit(path.scope?.getBinding(mapped.id.name)) !== mapped.init) return null;
  const next = unwrapRuntimeExpr(step.init);
  if (next?.type !== 'CallExpression' || next.optional || next.arguments.length || memberKeyName(next.callee) !== 'next'
    || next.callee.optional || next.callee.object?.type !== 'Identifier' || next.callee.object.name !== mapped.id.name) return null;
  const call = unwrapRuntimeExpr(mapped.init);
  if (call?.type !== 'CallExpression' || call.optional || call.arguments.length !== 2 || call.callee.type !== 'Identifier'
    || !pureDefaultImportBinding(path, call.callee.name, tests)
    || pureImportEntryOf(path, call.callee.name, tests?.packages) !== 'iterator/map') return null;
  const iterator = unwrapRuntimeExpr(call.arguments[0]);
  if (iterator?.type !== 'CallExpression' || iterator.optional || iterator.arguments.length !== 1
    || iterator.arguments[0].type === 'SpreadElement' || iterator.callee.type !== 'Identifier'
    || !pureDefaultImportBinding(path, iterator.callee.name, tests)
    || pureImportEntryOf(path, iterator.callee.name, tests?.packages) !== 'get-iterator') return null;
  const mapper = unwrapRuntimeExpr(call.arguments[1]);
  if (mapper?.type !== 'ArrowFunctionExpression' || mapper.async || mapper.params.length !== 2
    || mapper.params.some(param => param.type !== 'Identifier')) return null;
  const [item, index] = mapper.params;
  const selected = unwrapRuntimeExpr(mapper.body);
  const test = selected?.type === 'ConditionalExpression' && unwrapRuntimeExpr(selected.test);
  if (test?.type !== 'BinaryExpression' || test.operator !== '===' || test.left.type !== 'Identifier'
    || test.left.name !== index.name || test.right.value !== 0 || selected.alternate.type !== 'Identifier'
    || selected.alternate.name !== item.name || selected.consequent.type !== 'ObjectExpression') return null;
  return selected.consequent;
}

// the MIRROR's own literal read back: that render replaces the receiver with `{ <key>: { <member>:
// _X } }` and leaves the pattern exactly where it stood, so a later pass meets a leaf whose paired
// slot ALREADY holds our import or instance dispatch result. Claiming it again repeats the read
// or turns a static into an INSTANCE dispatch on the slot (`keys = _keys(_ref2)` beside `_Object$keys`). The
// pattern's own key path is what pairs the two, folded structurally so the SE-key spelling our
// render leaves in place names the slot its dotted twin names. A spread on the path
// makes the pairing unprovable.
// A nullable lazy mirror can occupy the receiver or a nested literal slot: its activation returns the original
// nullish value or an imported dispatcher read through its own captured parameter. A served
// activation beside a raw selecting arm cannot own that other arm's claim.
function patternSlotHoldsPureImport(path, tests, adapter, { defined = false, outerDefault = false } = {}) {
  function keyOf(prop) {
    const structural = foldedPropertyKeyName(prop);
    if (structural !== null || !adapter) return structural;
    const keyPath = pathOfNode(path, prop.key);
    return keyPath ? resolveKey({
      node: prop.key,
      computed: prop.computed,
      scope: keyPath.scope,
      path: keyPath,
      adapter,
      bailOnSideEffectKey: true,
    }) : null;
  }
  const keys = [];
  let defaultBoundary = false;
  let pattern = path.parentPath.node;
  let cur = path;
  for (; cur?.node; cur = cur.parentPath) {
    const { type } = cur.node;
    if (type === 'ObjectPattern') {
      pattern = cur.node;
      continue;
    }
    if (type === 'AssignmentPattern' && isPropertyNode(cur.parentPath?.node)) {
      if (defined || outerDefault) continue;
      defaultBoundary = true;
    }
    if (type !== 'Property' && type !== 'ObjectProperty') break;
    const key = keyOf(cur.node);
    if (key === null) return false;
    keys.unshift(key);
  }
  const host = cur?.node;
  let init = host?.type === 'VariableDeclarator' ? host.init
    : (host?.type === 'AssignmentExpression' && host.operator === '=' || host?.type === 'AssignmentPattern') ? host.right
      : destructureReceiverNode(cur, pattern, adapter?.isMutatedStaticSlot ?? adapter?.isMutatedStatic);
  if (!init || !keys.length) return false;
  let sourcePath = cur;
  if (host?.type === 'AssignmentPattern' && FUNCTION_LIKE_NODE_TYPES.has(cur.parentPath?.node?.type)) {
    const caller = resolveFallbackReceiver(cur, host, adapter?.isMutatedStaticSlot ?? adapter?.isMutatedStatic);
    if (caller?.callPath && peelReceiverSequenceTail(caller.rhsNode)?.type === 'ObjectExpression') {
      init = caller.rhsNode;
      sourcePath = caller.callPath;
    }
  }
  const receiver = peelReceiverSequenceTail(init);
  // A body-entry capture keeps the original receiver default on its actual parameter binding.
  // Follow only that direct, unwritten binding; an arbitrary alias names no prior output.
  if (receiver?.type === 'Identifier') {
    const binding = path.scope?.getBinding(receiver.name);
    const declared = bindingDeclarationPath(binding);
    if (binding?.kind === 'param' && !isReassignedBeyondDeclarator(binding)
      && declared?.node.type === 'AssignmentPattern' && declared.node.left.type === 'Identifier'
      && declared.node.left.name === receiver.name) {
      init = declared.node.right;
      sourcePath = declared;
    }
  }
  const mapped = mappedIteratorPatternSource(init, path, tests);
  if (mapped) {
    init = mapped;
    sourcePath = pathOfNode(path, mapped) ?? sourcePath;
  }
  const arms = flattenBranchingValueNodes([init]);
  const pairings = canonAnswerTable(patternSlotHoldsPureImport, []);
  // Only arms that can supply another claim compete with a rendered mirror. A
  // nullish arm fails before reading a key. An opaque nested fallback supplies no
  // statically known slot, and cannot prove a separate default expression dead.
  const candidates = arms.length < 2 ? arms : arms.filter(arm => {
    if (isNullLiteralNode(arm)) return false;
    if (!defined && (arm.type === 'MemberExpression' || arm.type === 'OptionalMemberExpression')
      && arm.object?.type === 'Identifier' && POSSIBLE_GLOBAL_OBJECTS.has(entryToGlobalHint(
      pureImportEntryOf(path, arm.object.name, tests.packages),
    ))) {
      const name = memberKeyName(arm);
      if (name && isKnownGlobalName(name) && !hasOwnStaticDefinition(name, keys[0])) return false;
    }
    if (arm.type !== 'Identifier') return true;
    const at = pathOfNode(sourcePath, arm);
    const parent = at?.parentPath?.node;
    const test = parent?.type === 'ConditionalExpression' && parent.test;
    if (test?.type === 'BinaryExpression'
      && (test.operator === '==' && parent.consequent === arm || test.operator === '!=' && parent.alternate === arm)) {
      const checked = unwrapRuntimeExpr(isNullLiteralNode(test.left) ? test.right : isNullLiteralNode(test.right) ? test.left : null);
      const value = checked?.type === 'AssignmentExpression' && checked.operator === '=' ? checked.left : checked;
      if (value?.type === 'Identifier' && value.name === arm.name) return false;
    }
    if (defined || isKnownGlobalName(arm.name)) return true;
    const binding = at?.scope?.getBinding(arm.name);
    if (!binding) return false;
    const decl = bindingDeclarationPath(binding)?.node;
    return keys.length === 1 || decl?.init?.type !== 'ObjectExpression' || isReassignedBeyondDeclarator(binding)
      || !!adapter?.isWrittenContainerSlot?.(arm.name, keys, decl, at, arm);
  });
  const owned = candidates.length > 0 && candidates.every(arm => {
    let node = peelReceiverSequenceTail(arm);
    let callee = null;
    let capture = null;
    let guardedCapture = false;
    for (const [index, key] of keys.entries()) {
      const nestedCallee = node?.type === 'CallExpression' && !node.optional && node.arguments.length === 1
        && node.arguments[0].type !== 'SpreadElement' ? unwrapRuntimeExpr(node.callee) : null;
      const nestedCapture = FUNCTION_LIKE_NODE_TYPES.has(nestedCallee?.type) && !nestedCallee.async && !nestedCallee.generator
        && nestedCallee.params.length === 1 && nestedCallee.params[0].type === 'Identifier'
        && nestedCallee.body.type === 'BlockStatement' && nestedCallee.body.body.length === 1 && !nestedCallee.body.directives?.length
        ? nestedCallee.params[0].name : null;
      if (nestedCapture) {
        callee = nestedCallee;
        capture = nestedCapture;
        if (arms.length !== 1) return false;
        const returned = singleReturnBodyExpression(callee.body);
        guardedCapture = returned?.type !== 'ObjectExpression';
        if (!guardedCapture) node = returned;
        else {
          if (callee.type !== 'ArrowFunctionExpression') return false;
          const test = returned?.type === 'ConditionalExpression' ? unwrapRuntimeExpr(returned.test) : null;
          if (test?.type !== 'BinaryExpression' || test.operator !== '==' || test.left.type !== 'Identifier'
            || test.left.name !== capture || !isNullLiteralNode(test.right)
            || returned.consequent.type !== 'Identifier' || returned.consequent.name !== capture) return false;
          node = unwrapRuntimeExpr(returned.alternate);
        }
      }
      if (node?.type !== 'ObjectExpression') return false;
      // A deliberately native mirror owns its unchanged fallback too; that is not
      // a proof that the slot is defined for a separate default-expression claim.
      if ((!defined || outerDefault) && nativeMirrorSlots(node, sourcePath, tests, capture)?.has(key)) return true;
      let slots = pairings?.get(node);
      if (slots === undefined) {
        const entries = wrapperLiteralEntries(node, { propertyNodes: true, keyOf });
        slots = entries.some(([name]) => name === null) ? null : new Map(entries);
        pairings?.set(node, slots);
      }
      const prop = slots?.get(key);
      const getter = prop?.type === 'ObjectMethod' && prop.kind === 'get' ? prop : prop?.kind === 'get' ? prop.value : null;
      if (getter) {
        if (!capture || getter.async || getter.generator || getter.params.length
          || getter.body.type !== 'BlockStatement' || getter.body.body.length !== 1 || getter.body.directives?.length) return false;
        node = unwrapRuntimeExpr(singleReturnBodyExpression(getter.body));
        // A nested slot can return its own captured activation. The next key must
        // prove that activation before reaching any imported dispatcher.
        if (index !== keys.length - 1 && node?.type !== 'CallExpression') return false;
      } else node = peelReceiverSequenceTail(prop?.value);
    }
    if (!defined && capture && node?.type === 'ConditionalExpression') {
      const kept = unwrapRuntimeExpr(node.alternate);
      const key = keys.at(-1);
      if (kept?.object?.name === capture && memberKeyName(kept) === key
        && ownGuardRenderShape(node, pathOfNode(sourcePath, node) ?? path, tests, key)) return true;
    }
    const dispatch = node?.type === 'CallExpression' && !node.optional && node.callee.type === 'Identifier'
      && node.arguments.length === 1 && node.arguments[0].type !== 'SpreadElement';
    if (dispatch) {
      if (defined) return false;
      // A nullable activation must dispatch its guarded value. An unconditional
      // data mirror already contains the served result, as a plain literal does.
      if (guardedCapture) {
        if (node.arguments[0].type !== 'Identifier' || node.arguments[0].name !== capture) return false;
        const argumentPath = pathOfNode(sourcePath, node.arguments[0]);
        if (bindingDeclarationPath(argumentPath?.scope?.getBinding(capture))?.node !== callee.params[0]) return false;
      }
      const getterPath = pathOfNode(sourcePath, node.callee);
      const entry = pureImportEntryOf(getterPath, node.callee.name, tests?.packages);
      const builtin = resolveBuiltIn({ kind: 'property', key: keys.at(-1), placement: null });
      if (builtin?.kind !== 'instance'
        || Object.values(builtin.desc.pure ?? {}).every(variant => variant?.dependencies?.[0] !== entry)) return false;
      node = node.callee;
    }
    if (node?.type !== 'Identifier') return false;
    const source = pathOfNode(sourcePath, node) ?? path;
    return pureDefaultImportBinding(source, node.name, tests);
  });
  // An already rendered default owns its leaves without activating the untouched
  // outer receiver. An unowned default is dead only if the enclosing mirror supplies
  // a defined value, not merely a dispatcher over a possibly missing receiver.
  return owned || defaultBoundary && patternSlotHoldsPureImport(path, tests, adapter, { defined: true, outerDefault: true });
}

// the pattern funnel: every destructure-prop census in one gate, ahead of both emitters'
// destructure routes. `metaPath` is the prop's path
export function ownEmittedPatternClaim(metaPath, tests, adapter = null) {
  if (tests.programMayHoldOwnOutput && !tests.programMayHoldOwnOutput(rootProgramOf(metaPath))) {
    return tests.scopeMayHoldOwnMemo?.(metaPath.scope) && ownRenderedPatternReceiver(metaPath, tests) || false;
  }
  if (defaultHoldsPureImport(metaPath, tests)
    || patternDefaultHoldsPureImport(metaPath, tests, adapter)
    || patternSlotHoldsPureImport(metaPath, tests, adapter)
    || ownRenderedPatternReceiver(metaPath, tests)
    || computedKeyIsMintedImport(metaPath.node, metaPath, tests)) return true;
  const value = metaPath.node?.value;
  const local = patternSlotTarget(value);
  // the prop's own key names WHAT a bare-binding rebind beside it must read - a computed spelling
  // qualifies only where it folds to a plain string
  const keyNode = metaPath.node?.key;
  const key = metaPath.node?.computed
    ? typeof keyNode?.value === 'string' ? keyNode.value : null
    : keyNode?.name ?? (typeof keyNode?.value === 'string' ? keyNode.value : null);
  return local?.type === 'Identifier'
    && overwriteRebindSibling(metaPath, { localName: local.name, key, ...tests });
}

// census reducer for the SENTINEL POSITIONS the emitters print `_unusedN` into: a
// rest-rebuild's value slot, the SE-key form's computed one, the nested-instance plain
// spelling. a name bound there and read nowhere else is what a re-parse adopts as its own
// sentinel (`adoptUnusedNames`); a user binding in that position that IS read somewhere
// keeps its rewrite. Several pattern slots may write the same sentinel; those occurrences
// and the assignment-form pair's bare initless `var _unusedN;` id are not reads.
// Local exports are external reads; neither emitter exports its generated sentinels.
export function restSentinelNamesReducer() {
  const sentinelCandidates = new Map();
  const sentinelShapedReads = new Map();
  function visit(node, { parentNode, underTypeAnnotation }) {
    if (node.type === 'ExportNamedDeclaration' && node.exportKind !== 'type') {
      // An external read stays live regardless of the number or order of pattern writes.
      if (node.declaration?.type === 'VariableDeclaration') {
        for (const declarator of node.declaration.declarations) walkPatternIdentifiers(declarator.id, id => {
          if (UNUSED_NAME_PATTERN.test(id.name)) sentinelShapedReads.set(id.name, Infinity);
        });
      } else if (!node.source) for (const specifier of node.specifiers) {
        const id = specifier.local;
        if (specifier.exportKind !== 'type' && id?.type === 'Identifier' && UNUSED_NAME_PATTERN.test(id.name)) {
          sentinelShapedReads.set(id.name, Infinity);
        }
      }
    } else if (node.type === 'ObjectPattern') {
      for (const p of node.properties) {
        if ((p.type === 'Property' || p.type === 'ObjectProperty') && !p.shorthand
          && p.value?.type === 'Identifier' && UNUSED_NAME_PATTERN.test(p.value.name)) {
          sentinelCandidates.set(p.value.name, (sentinelCandidates.get(p.value.name) ?? 0) + 1);
        }
      }
    } else if (node.type === 'JSXIdentifier' && jsxIdentifierReferencesBinding(node, parentNode)
      && UNUSED_NAME_PATTERN.test(node.name)) {
      sentinelShapedReads.set(node.name, Infinity);
    } else if (node.type === 'Identifier' && !underTypeAnnotation
      && UNUSED_NAME_PATTERN.test(node.name) && blocksUidSlot(parentNode, node)) {
      const initlessVarId = parentNode?.type === 'VariableDeclarator' && parentNode.id === node && !parentNode.init;
      if (!initlessVarId) {
        sentinelShapedReads.set(node.name, (sentinelShapedReads.get(node.name) ?? 0) + 1);
      }
    }
  }
  function result() {
    // Only the candidate's pattern writes may occur; any other use keeps it live.
    const unread = [...sentinelCandidates].filter(([name, count]) => sentinelShapedReads.get(name) === count);
    return { restSentinelNames: new Set(unread.map(([name]) => name)) };
  }
  return { types: ['ExportNamedDeclaration', 'ObjectPattern', 'JSXIdentifier', 'Identifier'], visit, result };
}
