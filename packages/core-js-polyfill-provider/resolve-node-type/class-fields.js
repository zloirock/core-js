// Class / object field-flow type inference. mutable fields can't be typed from their init
// alone (`#x = null` + later `this.#x = arr()` would mis-narrow to nullable). this cluster
// gathers every value that could flow into a field via:
//   1. init expression                                (always)
//   2. `this.<field> = Y` writes inside own methods   (instance / static)
//   3. subclass `this.<field>` writes                  (instance / static)
//   4. module-wide `<receiver>.<field> = Y` writes     (when receiver matches the closure)
// folds the candidate set via `commonType` skipping nullable/never. Mixed families keep
// their dispatch hints separately; an unenumerable writer set keeps both answers unknown.
//
// Public surface:
//   resolveClassFieldType(member)              - cached folded type for `class.field`
//   classCallableSlotReassigned(member)        - is the callable slot rewritten anywhere?
//   resolveObjectFieldFlow(objPath, name, ...) - cached folded type for `obj.field`
//   staticFieldShadowable(...)                 - can a static field shadow the looked-up member?
//   instanceMemberShadowable(...)              - same question on the instance side
//   thisAnchorIsProvable(...)                  - is the `this` receiver pinned to one class?
//   ownerMethodFns(...) / staticOwnerMethodFns(...) - own-method function nodes of a class
//   reset()                                    - per-file cache invalidation
//
// The biggest factory dep is `resolveNodeType` (factory's main entry) - threaded through a thunk
// because it's defined later in the factory body and recursive. Module-internal state (all module
// caches) reset together.
import {
  createClassMemberShape,
  createMemberWriteShape,
  memberWriteReceiverPath,
  memberWriteTargetPath,
} from './class-member-shapes.js';
import {
  cachedContainerPaths,
  classBodyMemberPaths,
  classDefinitionTimePaths,
  parameterPropertyIndex,
  forEachPatternWriteMember,
  hasDeferredContextAncestor,
  writeSitsInEarlySlot,
  writeNeverRuns,
  declaratorBindsName,
  peelSkippableWrapperPath,
  unwrapRuntimeExpr,
  ownThisMemberKeyName,
  prototypeValueMayDispatch,
  valueMayBeCallable,
  peelTransparentExprAncestorPath,
  walkAstChildren,
  OBJECT_PROTOTYPE_FUNCTION_KEYS,
  propertyInstallsPrototype,
  prototypeChainMayLend,
  isDeleteTarget,
} from '../helpers/ast-patterns.js';
import { isPrivateMemberNode, moduleStatements } from './ast-shapes.js';
import { isLoopStatement } from './exit-analysis.js';
import { $Object, $Primitive, nodeRangeContains } from './base.js';

// Index key for a dynamic computed `this[expr]` write in a receiver body.
const WILDCARD_THIS_WRITE = Symbol('wildcardThisWrite');

// program -> namespace name -> its `export` statements. the namespace layout is a property of
// the parse, but the scan below used to run WHOLE-program per `this.<static>` resolution, so a
// class with M static reads over a program of N nodes paid O(M * N). indexed once instead
const namespaceExportsByProgram = new WeakMap();

function namespaceExportsIndex(programNode) {
  let index = namespaceExportsByProgram.get(programNode);
  if (index) return index;
  index = new Map();
  (function scan(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) scan(item);
      return;
    }
    if (typeof node.type !== 'string') return;
    if (node.type === 'TSModuleDeclaration' && node.id?.type === 'Identifier') {
      let statements = index.get(node.id.name);
      if (!statements) index.set(node.id.name, statements = []);
      // `moduleStatements` guards the babel@7 dotted-namespace shape (`namespace X.Y {}` ->
      // body is a NESTED TSModuleDeclaration, not a TSModuleBlock): a bare `body.body` there
      // is the inner block OBJECT, and a for-of over it throws and aborts the file transform.
      // the dotted form's exports live on `X.Y`, not `X`, so treating it as no direct member
      // (the nested decl is not an ExportNamedDeclaration) is also semantically correct
      const body = moduleStatements(node);
      if (body) for (const stmt of body) {
        if (stmt.type === 'ExportNamedDeclaration') statements.push(stmt);
      }
    }
    walkAstChildren(node, scan);
  })(programNode);
  namespaceExportsByProgram.set(programNode, index);
  return index;
}

// A merged namespace supplies runtime statics after the class definition. A descendant's
// export can override the inherited slot; the anchor's export matters only for an inherited read.
function namespaceMergeDeclaresStatic({ programNode, descendant, fieldName, classPath, anchorNamespaceOverrides }) {
  const classNames = new Set();
  for (const sub of descendant.paths) {
    if (sub === classPath && !anchorNamespaceOverrides) continue;
    const name = sub.node?.id?.name;
    if (name) classNames.add(name);
  }
  if (!classNames.size) return false;
  return [...classNames].some(name => namespaceExportsSlot(programNode, name, fieldName));
}

function namespaceExportsSlot(programNode, className, fieldName) {
  const statements = namespaceExportsIndex(programNode).get(className);
  if (!statements) return false;
  for (const stmt of statements) {
    // specifier form (`function f() {}; export { f };` / `export { f as g }`): the
    // EXPORTED name becomes the runtime static slot
    const { specifiers } = stmt;
    if (specifiers) for (const spec of specifiers) {
      const exported = spec.exported?.name ?? spec.exported?.value;
      if (exported === fieldName) return true;
    }
    const decl = stmt.declaration;
    if (!decl) continue;
    if (decl.type === 'VariableDeclaration') {
      const { declarations } = decl;
      if (declarations) for (const d of declarations) {
        // a destructuring export (`export const { list } = src()` / `[list]` / renamed /
        // rest / nested / defaulted) binds the runtime static slot exactly like the
        // identifier form - the shadow census must count every pattern-bound name
        if (declaratorBindsName(d, fieldName)) return true;
      }
    } else if (decl.id?.type === 'Identifier' && decl.id.name === fieldName) return true;
  }
  return false;
}

export function createClassFields({
  anchorPathScope,
  resolveComputedKeyName,
  isMutatedStatic,
  objectDispatchesForeignPrototype,
  t,
  getKeyName,
  literalKeyValue,
  singleQuasiString,
  memoize,
  findProgramPath,
  methodFnPath,
  findObjectMember,
  resolveObjectMember,
  resolveNodeType,
  resolveReturnType,
  resolveReturnUnionHints,
  mergeArmHints,
  scanThisNodes,
  getModuleFieldIndex,
  pushIfWriteMatches,
  classBindingName,
  isClassExported,
  isReceiverNewOfClass,
  classRefLandsOutside,
  collectClassDescendantPaths,
  getClassBindingClosure,
  classAncestorPaths,
  getClassConstructorNames,
  resolveExpressionToClassPath,
  resolveRuntimeExpression,
  getClassInstanceClosure,
  getClassInstanceTemporalBound,
  getClosureTemporalBound,
  isReceiverInClosure,
  isReceiverPrototypeInClosure,
  computeObjectAliasClosure,
  isNullableOrNever,
  commonType,
  foldUnionTypes,
  getDecisionAdapter,
}) {
  // member-kind predicates - see `./class-member-shapes.js` for the shared definitions.
  // field-flow scan needs both shapes - methods own `this.<X>` writes, properties are the
  // field targets
  const { isMethodMember, isPropertyMember } = createClassMemberShape({ t });

  // shared resolve-fold-cache shape for class-field and object-field flow scans. caches
  // by prop-node identity, seeds a `null` sentinel before invoking `candidatesFn` so
  // cross-referencing writes (`this.a = this.b; this.b = this.a`) bail to unknown instead
  // of recursing forever. Cache both the common Type and, when it cannot represent the union,
  // its dispatch families. Both queries share one writer census. Calls retain their candidates
  // so invocation-specific return folds reuse the census without confusing it with value types.
  // Candidate and inherited-presence scans run only on a cache miss.
  // delete-on-throw mirrors `resolveNodeType`'s `resolveCache` convention: if
  // `candidatesFn()` throws (e.g. transient cycle in walker), drop the sentinel so a
  // future query may retry instead of seeing stale `null`
  function resolveFieldFlow(propNode, cache, candidatesFn, inheritedTypeFn = null, resolveValue = null, keepCandidates = false) {
    if (cache.has(propNode)) return cache.get(propNode);
    cache.set(propNode, null);
    let result;
    try {
      const candidates = candidatesFn();
      const inheritedType = inheritedTypeFn?.(candidates) ?? null;
      const type = inheritedType
        ? candidates?.length === 0 ? inheritedType : null
        : candidates ? resolveValue ? foldUnionTypes(candidates, resolveValue) : foldNonNullableCommon(candidates) : null;
      result = {
        type,
        hints: !type && candidates && !inheritedType && !resolveValue ? mergeArmHints(candidates, 0) : null,
      };
      if (keepCandidates) result.candidates = candidates;
    } catch (error) {
      cache.delete(propNode);
      throw error;
    }
    cache.set(propNode, result);
    return result;
  }

  // mutable field - init alone is unsound (sentinel `#x = null` + later `this.#x = arr()`).
  // fold init + every assignment to the field; all-nullable collapses to unknown so the
  // nullable-receiver short-circuit in `resolveCallReturnType` doesn't skip polyfill emission.
  // private (`#x`) is scope-closed; public / auto-accessor are externally writable, so we also
  // fold subclass `this.<field>` writes and module-wide `<expr>.<field> = Y` whose receiver
  // looks like `new ClassName(...)`. anonymous class expressions bail to unknown
  let classFieldTypeCache = [new WeakMap(), new WeakMap()];
  function resolveClassFieldType(member, unionHints = false, valueRead = false) {
    const fieldName = getKeyName(member.node.key);
    if (!fieldName) return null;
    const flow = resolveFieldFlow(
      member.node,
      classFieldTypeCache[+valueRead],
      () => collectClassFieldCandidates(member, fieldName, valueRead),
    );
    return flow?.[unionHints ? 'hints' : 'type'] ?? null;
  }

  // shared shape of class-field and object-field flow scans. phases:
  //   1. earlyBail (anonymous binding, exported binding) -> null candidates, no inference
  //   2. initPath -> seed candidate, including an unresolved initializer: the folds must account
  //      for that value as well as every later write, never silently drop it
  //   3. internalThisScan (own methods of class / object) -> `this.<field> = ...` writes
  //   4. programGate (leak detection: instances escaping via fn-arg / return / spread) -> bail.
  //      a private field is scope-closed (can't escape), so its gate never bails
  //   5. programWritesPush (subclass `this.X = ...` + module-wide `<expr>.X = Y` writes; for a
  //      private field, the in-class-body `<expr>.#X = Y` writes - see the per-collector branches).
  //      returns false on the same "writer set not enumerable" verdict phase 3 can reach, since the
  //      surfaces it scans - descendants and ancestors - carry wildcards of their own
  // null result signals "writer set not enumerable" - caller treats as no inference
  function collectFieldCandidates(opts) {
    if (opts.earlyBail?.()) return null;
    const candidates = [];
    if (opts.initPath?.node) candidates.push(opts.initPath);
    // a false verdict means the surface holds a write the scan cannot attribute to a field -
    // the writer set is not enumerable, which is the same "no inference" signal as an early bail
    if (opts.internalThisScan && opts.internalThisScan(candidates) === false) return null;
    const program = findProgramPath(opts.anchor);
    if (!program) return candidates;
    if (opts.programGate?.(program)) return null;
    // the push phase scans surfaces the class does not own - descendants and ancestors - and those
    // hold wildcards too. a `this[k] = v` in a SUBCLASS overwrites the slot this class declared,
    // and a base-class one runs with the subclass instance as `this`, so either verdict is the same
    // "writer set not enumerable" signal as an own-surface wildcard, and is returned the same way
    if (opts.programWritesPush?.(program, candidates) === false) return null;
    return candidates;
  }

  // a `#field` write is lexically pinned to its declaring class body, so a private field's writer set
  // is exactly the `<expr>.#field = Y` writes inside `classNode` - `internalThisScan` covers only the
  // `this.#field` subset, missing `C.#field = Y` (class binding) and `other.#field = Y` (sibling
  // instance). the scope walk stops at the nearest enclosing class THAT DECLARES a same-named
  // private member: a lexically-nested class WITHOUT its own `#field` still binds the outer
  // declaring class's slot, so its writes belong to the outer fold; a nested same-named twin
  // shares the module-field-index key and is excluded
  function nearestEnclosingClassIsThis(writePath, classNode, fieldName) {
    // canonical `#name` spelling on both sides so a public same-named member never shadows
    const spelled = typeof fieldName === 'string' && !fieldName.startsWith('#') ? `#${ fieldName }` : fieldName;
    for (let p = writePath.parentPath; p && !t.isProgram(p.node); p = p.parentPath) {
      if (!t.isClass(p.node)) continue;
      if (p.node === classNode) return true;
      const declaresTwin = (p.node.body?.body ?? []).some(m => m?.key && ownThisMemberKeyName(m) === spelled);
      if (declaresTwin) return false;
    }
    return false;
  }

  // a write inside a loop whose body ALSO contains the temporal `bound` (the observable use)
  // re-executes on the back-edge before the next-iteration use - its source position is past the
  // bound, but the loop makes it live, so it must NOT be dropped. a write in a SEPARATE loop after
  // the use (loop range excludes the bound) is genuinely dead and still drops
  function isWriteInsideLoopSpanningBound(writePath, bound) {
    if (bound === undefined || bound === null || !Number.isFinite(bound)) return false;
    for (let p = writePath.parentPath; p && !t.isProgram(p.node); p = p.parentPath) {
      if (t.isFunction(p.node)) return false;
      if (isLoopStatement(p.node) && nodeRangeContains(p.node, { start: bound, end: bound })) return true;
    }
    return false;
  }

  // walk module-wide `<expr>.<fieldName> = Y` writes (already filtered to `fieldName` via
  // `getModuleFieldIndex`), drop straight-line writes past the temporal `bound` (in-function
  // writes always fold - see above), fold remaining receivers matching `predicate` into `out`.
  // shared between class and object external-write phases
  function foldExternalWrites({ fieldName, predicate, bound, program, out }) {
    const index = getModuleFieldIndex(program);
    const writes = index.writesByField.get(fieldName);
    if (writes) for (const writePath of writes) {
      // a write nested in a DEFERRED context (a captured function body, or an instance class-field
      // initializer that runs at construction) executes whenever that context runs - its source
      // position says nothing about execution order, so it folds unconditionally; only straight-line
      // writes can be dropped by the source-position temporal bound. shares the canonical
      // `hasDeferredContextAncestor` with the read-side gate and the value-flow walk
      // a write in a slot its container evaluates early runs at a time its POSITION does not report,
      // exactly like a deferred one - the bound below cannot rank it, so it folds unconditionally
      if ((writePath.node.start ?? Infinity) >= bound
        && !hasDeferredContextAncestor(writePath)
        && !writeSitsInEarlySlot(writePath)
        && !isWriteInsideLoopSpanningBound(writePath, bound)) continue;
      // ... and a write in an arm the build never takes writes nothing (`writeNeverRuns`)
      if (writeNeverRuns({ write: writePath.node, usagePath: writePath, adapter: getDecisionAdapter() })) continue;
      pushIfWriteMatches(writePath, predicate, out);
    }
  }

  // `collectClassDescendantPaths` lives in `closure-analysis.js` (uses the same per-program
  // module-field index and is consumed by both the class-fields flow scan and the
  // class-instance closure builder)

  // private class members are scope-closed: `#foo` is only reachable from inside the class body, so
  // the writer set never bails on escape - but the in-body `<expr>.#foo = Y` writes (beyond `this.#foo`)
  // STILL feed its type, so the external-write fold runs (gated to this class body). every private
  // shape (field / method / accessor / static) is recognised by `isPrivateMemberNode` via its key

  // dispatch to static-vs-instance pipeline. static fields are mutated via the class
  // binding (`C.x = Y`); instance fields are mutated via instance bindings (`<inst>.x = Y`)
  // including subclass instances. private fields fold only their in-class-body writes (scope-closed)
  function collectClassFieldCandidates(member, fieldName, valueRead = false) {
    const classPath = member.parentPath.parentPath;
    const isPrivate = isPrivateMemberNode(member.node);
    if (!isPrivate && !classBindingName(classPath)) return null;
    return member.node.static
      ? collectStaticFieldCandidates({ member, fieldName, classPath, isPrivate, valueRead })
      : collectInstanceFieldCandidates({ member, fieldName, classPath, isPrivate, valueRead });
  }

  // class binding escapes externally when its closure (relaxed classifier: trivial for
  // member-access / new / extends / instanceof / type-position / known-non-mutating call
  // arg) returns null. covers ALL outbound mutation channels in one check:
  //   - decl-as-export `export class C` / `export const C = class {}`
  //   - separate-spec `export { C }` / destructure-rename `export const { C: D } = ...`
  //   - bare default `export default C`
  //   - function-arg leak `f(C)`
  //   - object-property value `const wrapper = { C }`
  //   - array element `const arr = [C]`
  // any of these means external code can do `C.prototype.X = Y` / install a setter /
  // replace a method, which affects instance reads downstream. broader than
  // `isClassExported` (binding-name-only) - the export-name check stays as a cheap
  // earlyBail short-circuit; this is the comprehensive fallback
  function classBindingEscapes(classPath, program, valueRead) {
    return getClassBindingClosure(classPath, program, valueRead) === null;
  }

  // is a `this` inside an instance member PROVABLY an instance of the lexical class? both closures
  // answer one half of the extraction question - the binding side covers the `C.prototype.<method>`
  // hop, an escaped class binding and a held static, the instance side covers `new C().<method>` and
  // a held `super.<method>`. either bailing means an own-this method can reach a foreign receiver,
  // and the method body then runs against a type the lexical class does not describe
  function thisAnchorIsProvable(classPath) {
    const program = findProgramPath(classPath);
    if (!program) return false;
    return getClassBindingClosure(classPath, program) !== null && getClassInstanceClosure(classPath, program) !== null;
  }

  // descendant paths when the subclass universe is closed and enumerable; null when the class
  // binding escapes (an external subclass could exist) or descendants aren't enumerable. null
  // is the shared "subclasses not safely knowable" signal for the static-shadow check and the
  // instance-field external-write gate
  function closedDescendants(classPath, program, valueRead) {
    if (classBindingEscapes(classPath, program, valueRead)) return null;
    return collectClassDescendantPaths(classPath, program);
  }

  // `this.<staticField>` inside a static method reads the field off the runtime `this`, which
  // for an inherited static method is the calling subclass, not the lexical class. a subclass
  // can override a typed static field with a wider type (base `number[]`, sub `any`) and store
  // an incompatible runtime value, so a narrow off the lexical declaration is unsound for
  // `this`-rooted access. report shadowable when subclasses aren't safely knowable or an
  // in-module descendant declares an own static member of the same name. explicit `Base.<field>`
  // access is unaffected (it reads the named class's own slot), so the caller gates this on
  // `this`-rooted reads only
  function staticFieldShadowable(classPath, fieldName, anchorNamespaceOverrides = false, localOnly = false) {
    const program = findProgramPath(classPath);
    if (!program) return true;
    const descendant = localOnly ? collectClassDescendantPaths(classPath, program) : closedDescendants(classPath, program);
    if (!descendant) return true;
    for (const sub of descendant.paths) {
      if (sub !== classPath && declaresStaticMember(sub, fieldName)) return true;
    }
    const writes = getModuleFieldIndex(program).writesByField;
    for (const write of [...writes.get(fieldName) ?? [], ...writes.get(null) ?? []]) {
      const receiver = memberWriteReceiverPath(write);
      if (!receiver?.node || writeNeverRuns({ write: write.node, usagePath: write, adapter: getDecisionAdapter() })) continue;
      const owner = writeTargetClassPath(receiver, true);
      if (owner && owner.node !== classPath.node && descendant.nodes.has(owner.node)) return true;
    }
    return namespaceMergeDeclaresStatic({ programNode: program.node, descendant, fieldName, classPath, anchorNamespaceOverrides });
  }

  function classNamespaceDeclares(classPath, fieldName) {
    const name = classPath.node.id?.name;
    return !!name && namespaceExportsSlot(findProgramPath(classPath).node, name, fieldName);
  }

  // does a class-body member shadow `fieldName`? a computed key only names a fixed slot when it
  // is a static literal (`['x']` / `[`x`]` / `[0]`); a dynamic `[expr]` could evaluate to
  // `fieldName` at runtime and can't be ruled out, so it counts as a possible shadow
  // (conservative - an unrecognised dynamic-key override would otherwise keep an unsound narrow).
  // getKeyName can't decide this: for a computed `[k]` it returns the identifier name `k`,
  // indistinguishable from the literal `['k']`, so computed keys route through literalKeyValue
  function declaresPossibleShadow(node, fieldName) {
    if (node.computed) {
      const staticKey = literalKeyValue(node.key) ?? singleQuasiString(node.key);
      // a fixed-slot key is a string-normalised literal (numeric keys arrive stringified); anything
      // else is a dynamic `[expr]` that could be `fieldName` at runtime, so it counts as a shadow
      if (typeof staticKey !== 'string') return true;
      return staticKey === fieldName;
    }
    return getKeyName(node.key) === fieldName;
  }

  // does the class body declare an own static member named `fieldName`? any same-named static
  // slot (data field, method, accessor) in a subclass shadows the inherited field read - a
  // same-kind override of incompatible type is rejected by TS, but widening to a method /
  // accessor / `any`-typed field is not, so match all static slots conservatively
  function declaresStaticMember(classPath, fieldName) {
    for (const bodyMember of classBodyMemberPaths(classPath)) {
      const { node } = bodyMember;
      if (node?.static && declaresPossibleShadow(node, fieldName)) return true;
    }
    return false;
  }

  // instance-side analog of `staticFieldShadowable`: `this.<member>` inside an inherited
  // non-static method / getter reads off the runtime instance, which for an inherited method
  // is a subclass instance, not the lexical class. a subclass can override a typed instance
  // member (method / getter / field) with a widened (`any`) or shape-changing slot and store
  // an incompatible runtime value, so a narrow off the lexical declaration is unsound for
  // `this`-rooted access. report shadowable when subclasses aren't safely knowable (binding
  // escapes -> external subclass possible) or an in-module descendant declares an own instance
  // member of the same name. explicit `inst.<member>` access reads the static type and stays
  // narrowed (caller gates this on `this`-rooted reads only)
  function instanceMemberShadowable(classPath, fieldName) {
    const program = findProgramPath(classPath);
    if (!program) return true;
    const descendant = closedDescendants(classPath, program);
    if (!descendant) return true;
    for (const sub of descendant.paths) {
      if (sub !== classPath && declaresInstanceMember(sub, fieldName)) return true;
    }
    return false;
  }

  // does the class body declare an own NON-static member named `fieldName`? matches any
  // instance slot (data field, method, accessor); a widening / `any`-typed / shape-changing
  // override shadows the inherited member read. StaticBlock carries no key and is skipped
  function declaresInstanceMember(classPath, fieldName) {
    for (const bodyMember of classBodyMemberPaths(classPath)) {
      const { node } = bodyMember;
      if (node?.kind === 'constructor' && parameterPropertyIndex(node.value ?? node, fieldName) !== -1) return true;
      if (node && !node.static && node.type !== 'StaticBlock' && declaresPossibleShadow(node, fieldName)) return true;
    }
    return false;
  }

  // static field flow: writes via `<class-binding>.<field> = Y` from anywhere in the module,
  // plus `this.<field> = Y` writes inside static methods AND static blocks (`this` there is
  // the class itself). class-binding closure includes the class identifier and any
  // `const Alias = ClassName` aliases. without this split, static external writes through
  // class binding (`C.x = Y`) would fail the instance predicate and stay unsound, emitting
  // narrow polyfills that break at runtime when the field has been mutated to a different type
  function collectStaticFieldCandidates({ member, fieldName, classPath, isPrivate, valueRead }) {
    let closure = null;
    let descendant = null;
    const descendantClosures = [];
    return collectFieldCandidates({
      earlyBail: () => !isPrivate && isClassExported(classPath),
      initPath: isMethodMember(member.node) ? methodFnPath(member) : member.get('value'),
      internalThisScan: candidates => appendThisWritesFor(getStaticMethodThisWrites(classPath), fieldName, candidates),
      anchor: classPath,
      programGate: program => {
        if (isPrivate) return false;
        closure = getClassBindingClosure(classPath, program, valueRead);
        if (closure === null) return true;
        // a descendant inherits the static slot: `Sub.<field> = Y` and subclass static
        // `this.<field> = Y` mutate it just like a base write. mirror the instance path -
        // when the subclass universe is not enumerable, bail (an unknown subclass could write)
        descendant = closedDescendants(classPath, program, valueRead);
        if (!descendant) return true;
        for (const sub of descendant.paths) {
          if (sub === classPath) continue;
          const subClosure = getClassBindingClosure(sub, program, valueRead);
          if (subClosure === null) return true;
          descendantClosures.push(subClosure);
        }
        return false;
      },
      programWritesPush: (program, candidates) => {
        // private static field: not inherited, scope-closed - its writers are the `<expr>.#field = Y`
        // writes inside this class body (`C.#field = Y` plus the `this.#field` writes internalThisScan
        // already pushed). descendant / closure are unbuilt for private (programGate short-circuits)
        if (isPrivate) {
          foldExternalWrites({
            fieldName,
            predicate: p => nearestEnclosingClassIsThis(p, classPath.node, fieldName),
            bound: Infinity,
            program,
            out: candidates,
          });
          return;
        }
        // every descendant's static surface - subclass static `this.<field> = Y` / static-block
        // writes feed the inherited slot. skip the base (internalThisScan already covered it)
        for (const sub of descendant.paths) {
          if (sub === classPath) continue;
          if (!appendThisWritesFor(getStaticMethodThisWrites(sub), fieldName, candidates)) return false;
        }
        // and every ANCESTOR's static surface: static methods are inherited, so `Sub.method()` runs
        // the BASE body with `this` bound to the subclass, and its `this.<field> = Y` writes land on
        // the slot the subclass declared. twin of the instance plane's ancestor walk
        for (const ancestor of classAncestorPaths(classPath)) {
          if (ancestor.path
            && !appendThisWritesFor(getStaticMethodThisWrites(ancestor.path), fieldName, candidates)) return false;
        }
        // static-field temporal narrow not yet modeled (any `<C>.<X>` use could be a deferred
        // call observing static state). bound = Infinity keeps the existing fold-all behavior.
        // predicate matches the base class binding OR any descendant class binding (`Sub.<field> = Y`)
        function predicate(p) {
          return isReceiverInClosure(p, closure) || descendantClosures.some(c => isReceiverInClosure(p, c));
        }
        foldExternalWrites({ fieldName, predicate, bound: Infinity, program, out: candidates });
      },
    });
  }

  // instance field flow: writes via `<inst-binding>.<field> = Y` from any instance binding
  // of the class OR any subclass (transitively), plus `this.<field> = Y` writes inside
  // non-static methods of base + subclasses. instance closure includes subclass `new
  // Sub()` bindings so `class Sub extends Base; const s = new Sub();
  // s.x = "string"` is captured (a base-only closure check would miss it).
  // class-binding-escape gate fires BEFORE instance closure build: any escape channel
  // means external `C.prototype.<field>` install can affect instance reads (see
  // `classBindingEscapes` doc for the channel list)
  function collectInstanceFieldCandidates({ member, fieldName, classPath, isPrivate, valueRead }) {
    let closure = null;
    let descendant = null;
    return collectFieldCandidates({
      earlyBail: () => !isPrivate && isClassExported(classPath),
      initPath: isMethodMember(member.node) ? methodFnPath(member) : member.get('value'),
      internalThisScan: candidates => appendThisWritesFor(getInstanceMethodThisWrites(classPath), fieldName, candidates),
      anchor: classPath,
      programGate: program => {
        if (isPrivate) return false;
        descendant = closedDescendants(classPath, program, valueRead);
        if (!descendant) return true;
        closure = getClassInstanceClosure(classPath, program, valueRead);
        return closure === null;
      },
      programWritesPush: (program, candidates) => {
        // private instance field: scope-closed - its writers are the `<expr>.#field = Y` writes inside
        // this class body (`other.#field = Y` on a sibling instance plus the `this.#field` writes
        // internalThisScan pushed). bound=Infinity (fold all): a private field can't be observed by an
        // external deferred call, so folding every in-body write is the sound widening direction.
        // closure / descendant are unbuilt for private (programGate short-circuits)
        if (isPrivate) {
          foldExternalWrites({
            fieldName,
            predicate: p => nearestEnclosingClassIsThis(p, classPath.node, fieldName),
            bound: Infinity,
            program,
            out: candidates,
          });
          return;
        }
        // an aliased `new D()` (`const D = C`) instantiates this class too, so the shared
        // constructor-name set (class + subclasses + binding aliases) drives both the temporal
        // bound and the external-write predicate - without it an `new D().field = X` write would
        // silently drop from field-flow narrowing
        const constructorNames = getClassConstructorNames(classPath, program);
        const bound = getClassInstanceTemporalBound(closure, constructorNames, descendant.nodes, program);
        // every descendant's non-static methods - subclass `this.X = Y` writes affect the
        // inherited field slot. recursive via descendant set, not just direct subclasses;
        // skip the base classPath since `internalThisScan` already covered it
        for (const sub of descendant.paths) {
          if (sub === classPath) continue;
          if (!appendThisWritesFor(getInstanceMethodThisWrites(sub), fieldName, candidates)) return false;
        }
        // and every ANCESTOR's non-static methods: an inherited method runs with this instance as
        // `this`, so a base-class `this.<field> = Y` writes the slot the SUBCLASS declared. the
        // descendant walk above covers the other direction only
        for (const ancestor of classAncestorPaths(classPath)) {
          if (ancestor.path
            && !appendThisWritesFor(getInstanceMethodThisWrites(ancestor.path), fieldName, candidates)) return false;
        }
        function predicate(p) {
          // the constructor-name set is the fast filter; the class NODES are the proof. a
          // same-named class in another scope answers to the same name, and folding ITS
          // instance write in widens a field this class never sees written
          return isReceiverInClosure(p, closure)
            // `C.prototype.<slot> = ...` reaches every instance, so it belongs to this fold too
            || isReceiverPrototypeInClosure(p, closure)
            || (isReceiverNewOfClass(p, constructorNames)
              && !classRefLandsOutside(unwrapRuntimeExpr(p.node)?.callee, p.scope, descendant.nodes));
        }
        foldExternalWrites({ fieldName, predicate, bound, program, out: candidates });
      },
    });
  }

  // mirror of `resolveClassFieldType` for object-literal property reads through `this.<name>`.
  // returns the folded RHS-union type for a regular data property, threading flow scans
  // through both inside-method `this.<name> = ...` writes and module-wide
  // `<binding>.<name> = ...` external writes (when the literal has a stable binding name).
  // Accessors defer to `resolveObjectMember`; method and function-valued data calls fold
  // the returns of every writer. Anonymous (no binding name) objects: still scan inside-method
  // writes - external write set is just empty, not unknown. exported objects bail entirely.
  // missing prop (`fieldName` not declared in the literal): no init, but inside-method
  // `this.<field>` writes AND external `<binding>.<field>` writes both contribute - sentinel
  // keys the cache by (objectExpression, fieldName) so distinct missing fields on the same
  // literal don't share a slot
  // A guaranteed inherited toString returns a string; other inherited calls stay unknown.
  // `missingValue` proves absence for a runtime path projection; ordinary reads retain annotation fallbacks.
  // Internal `this` reads and calls share valueRead mode, so call mode is a separate cache axis.
  // The writer census belongs to the slot, but argument-dependent returns belong to each call.
  let objectFieldCaches = {
    slots: [new WeakMap(), new WeakMap(), new WeakMap(), new WeakMap()],
    missing: new WeakMap(),
    calls: [new WeakMap(), new WeakMap()],
    callables: new WeakMap(),
  };
  let objectFnPropWriteCache = new WeakMap();
  let objectFieldMissingSentinels = new WeakMap();
  function resolveObjectFieldFlow(objectPath, fieldName, callPath, unionHints = false, valueRead = false, missingValue = false) {
    const alternatives = [];
    const prop = findObjectMember(objectPath, fieldName, alternatives);
    // An unknown computed definition can win instead of the named slot. Data and
    // methods join its writer set; a spread or a possible accessor keeps the read open.
    if (alternatives.length && (!prop || alternatives.includes(null))) return null;
    if (alternatives.length && [prop, ...alternatives].some(item => item.node.kind === 'get' || item.node.kind === 'set')) {
      if (callPath || unionHints || callableSlotReassigned(objectPath, prop.node, fieldName)) return null;
      return foldUnionTypes([prop, ...alternatives], item => {
        if (item.node.kind === 'get') return resolveReturnType(methodFnPath(item));
        if (item.node.kind === 'set') return null;
        return resolveNodeType(t.isObjectMethod(item.node) ? methodFnPath(item) : item.get('value'));
      });
    }
    if (prop && t.isObjectMethod?.(prop.node) && (prop.node.kind === 'get' || prop.node.kind === 'set')) {
      if (unionHints) return null;
      // A getter's return and a setter-only undefined read both require the installed descriptor.
      const reassigned = callableSlotReassigned(objectPath, prop.node, fieldName);
      return reassigned ? null : resolveObjectMember(objectPath, fieldName, callPath);
    }
    const cacheKey = prop ? prop.node : missingFieldSentinel(objectPath.node, fieldName);
    const flow = resolveFieldFlow(
      cacheKey,
      missingValue ? objectFieldCaches.missing : objectFieldCaches.slots[+valueRead + (callPath ? 2 : 0)],
      () => {
        const candidates = collectObjectFieldCandidates(objectPath, prop, fieldName, valueRead);
        if (candidates) for (const item of alternatives) {
          candidates.push(t.isObjectMethod(item.node) ? methodFnPath(item) : item.get('value'));
        }
        return candidates;
      },
      // Own unknown keys/spreads and prototype installs invalidate inherited presence; the
      // candidate census owns handouts and writes. Keep this scan inside the field cache:
      // repeated reads of a large literal must not re-enumerate its properties.
      candidates => {
        if (prop || (!missingValue && !OBJECT_PROTOTYPE_FUNCTION_KEYS.has(fieldName)) || !objectPath.node.properties.every(item => {
          const key = item.computed ? resolveComputedKeyName(item.key, objectPath.scope, undefined, false) : getKeyName(item.key);
          // A setter-only slot has no callable declaration but still shadows the inherited value.
          return !propertyInstallsPrototype(item, false, true) && key !== null && key !== undefined && key !== fieldName;
        }) || objectDispatchesForeignPrototype(objectPath)) return null;
        if (OBJECT_PROTOTYPE_FUNCTION_KEYS.has(fieldName)
          && !isMutatedStatic('Object.prototype', fieldName) && !isMutatedStatic('Object', 'prototype')) {
          return new $Object('Function').mark('inheritedPresent');
        }
        // A closed literal with no own, inherited or written slot reads undefined.
        return missingValue && candidates?.length === 0 && !prototypeChainMayLend(
          fieldName,
          { adapter: { isMutatedStaticSlot: isMutatedStatic } },
          ['Object'],
        ) ? new $Primitive('undefined') : null;
      },
      null,
      !!callPath,
    );
    if (!callPath) return flow?.[unionHints ? 'hints' : 'type'] ?? null;
    if (flow?.type?.inheritedPresent) return fieldName === 'toString'
      ? unionHints ? new Set(['string']) : new $Primitive('string') : null;
    // A written intrinsic slot may still select its inherited implementation; its writer
    // list alone cannot prove which call runs. An ordinary missing slot has no such arm.
    if (!prop && OBJECT_PROTOTYPE_FUNCTION_KEYS.has(fieldName)) return null;
    function resolveCallable(value) {
      if (!value?.node) return null;
      return memoize(objectFieldCaches.callables, value.node, () => {
        const candidate = resolveRuntimeExpression(value);
        if (!t.isFunction?.(candidate?.node)) return null;
        // Literal bodies were checked by the holder closure. Written ordinary functions
        // and named aliases must not expose their receiver to an unknown slot writer.
        const own = prop && (t.isObjectMethod?.(prop.node) ? methodFnPath(prop).node : unwrapRuntimeExpr(prop.node.value));
        return candidate.node === own || t.isArrowFunctionExpression(candidate.node) || scannedMethodBody(candidate) ? candidate : null;
      });
    }
    // Parameterless, non-generic writers have one return fold for this slot. Other
    // writers depend on the invocation; determine the cache axis once per census.
    // An unresolved callable makes every return unknown; null rejects that census
    // before folding any bodies, even when another writer depends on arguments.
    if (flow && flow.callIndependent === undefined) {
      flow.callIndependent = flow.candidates?.reduce((independent, value) => {
        if (independent === null) return null;
        const fn = resolveCallable(value);
        return fn ? independent && !fn.node.params.length && !fn.node.typeParameters : null;
      }, true) ?? null;
    }
    if (!flow || flow.callIndependent === null) return null;
    const callKey = flow?.callIndependent ? objectPath.node : callPath.node;
    let cache = objectFieldCaches.calls[+valueRead].get(callKey);
    if (!cache) objectFieldCaches.calls[+valueRead].set(callKey, cache = new WeakMap());
    const callFlow = resolveFieldFlow(cacheKey, cache, () => flow?.candidates ?? null, null, value => {
      const fn = resolveCallable(value);
      return fn ? resolveReturnType(fn, callPath) : null;
    });
    if (!unionHints) return callFlow?.type ?? null;
    if (!callFlow || !flow?.candidates) return null;
    if (callFlow.returnHints === undefined) {
      // Seed before following return expressions: a recursive call has no finite proof here.
      callFlow.returnHints = null;
      try {
        callFlow.returnHints = mergeArmHints(flow.candidates, 0, value => {
          const fn = resolveCallable(value);
          return fn ? resolveReturnType(fn, callPath) : null;
        }, (value, depth) => {
          const fn = resolveCallable(value);
          return fn ? resolveReturnUnionHints(fn, callPath, depth) : null;
        });
      } catch (error) {
        delete callFlow.returnHints;
        throw error;
      }
    }
    return callFlow.returnHints;
  }

  // class-side twin of `callableSlotReassigned`: EVERY callable class member is a writable slot,
  // whatever its declaration shape - `this.m = ...` replaces a method shorthand exactly like a
  // function-valued field, so an observed write (or an unknown writer set) invalidates the
  // declared call/return narrowing either way. Value reads require a closed writer set too,
  // but holding a method alone does not open that set. Two DIFFERENT answers matter to calls, so the
  // verdict is ternary: 'written' means a write into this very slot was seen, 'unknown' means the
  // writer set is not enumerable (leaked instance - an external `inst.m = ...` cannot be ruled
  // out). a FIELD loses its narrow on either, because the narrowing comes from an initializer any
  // write replaces; a METHOD body physically exists, so only an observed write unseats it
  let classFnFieldWriteCache = [new WeakMap(), new WeakMap()];
  function classCallableSlotReassigned(member, requireTypedInitializer = true) {
    return memoize(
      classFnFieldWriteCache[+requireTypedInitializer],
      member.node,
      () => {
        const fieldName = getKeyName(member.node.key);
        if (!fieldName) return 'unknown';
        if (member.node.kind === 'get' || member.node.kind === 'set') {
          if (slotWriteSeen(member, fieldName, true)) return 'written';
          return collectClassFieldCandidates(member, fieldName, true) ? false : 'unknown';
        }
        const candidates = collectClassFieldCandidates(member, fieldName);
        // parsers disagree on whether a METHOD carries its function on the member node (estree nests
        // it under `.value`, babel puts the body on the member itself), so the slot's own declared
        // value is normalised out of the count rather than assumed present
        const declared = isMethodMember(member.node) ? !!methodFnPath(member)?.node : !!member.get('value')?.node;
        // A signature's value slot (Flow ambient methods) is not a runtime initializer.
        // Preserve the callable guard's fallback when that slot has no resolvable value.
        const init = member.get('value');
        // Constructor identity can be proven without an instance Type for its initializer.
        if (candidates && (!requireTypedInitializer || !init?.node || resolveNodeType(init))) {
          return candidates.length > declared ? 'written' : false;
        }
        // the full scan bails whole when the writer set is unenumerable, which would swallow the
        // writes it had already seen. those writes stay observable no matter who else can reach the
        // slot, so re-ask for them alone before reporting mere ignorance
        return slotWriteSeen(member, fieldName) ? 'written' : 'unknown';
      },
    );
  }

  // which class does a module-level `<expr>.<slot> = ...` write reach, on the plane the slot lives
  // on? a STATIC slot is written through the class itself (`C.m = fn`), an INSTANCE slot through the
  // prototype (`C.prototype.m = fn`) or through an instance (`new C().m = fn`, or a binding holding
  // one). asking only the static plane left every prototype and instance monkey-patch reported as
  // mere ignorance, and 'unknown' is exactly the verdict a declared method body survives
  function writeTargetClassPath(receiver, isStatic) {
    if (isStatic) return resolveExpressionToClassPath(receiver);
    const resolved = resolveRuntimeExpression(receiver);
    const node = resolved?.node;
    if (t.isMemberExpression(node) && !node.computed && node.property?.name === 'prototype') {
      return resolveExpressionToClassPath(resolved.get('object'));
    }
    if (t.isNewExpression(node)) return resolveExpressionToClassPath(resolved.get('callee'));
    return null;
  }

  // A named alias of inst.field can replace a method used later through this.field.
  // Index receiver classes once for each written method, including computed writes.
  const nestedFieldWriters = new WeakMap();
  function externalFieldWriters(classPath, field, method) {
    const program = findProgramPath(classPath);
    if (!program) return null;
    let byMethod = nestedFieldWriters.get(program.node);
    if (!byMethod) nestedFieldWriters.set(program.node, byMethod = new Map());
    const owners = [];
    for (const name of [method, null]) {
      let fields = byMethod.get(name);
      if (!fields) {
        fields = new Map();
        byMethod.set(name, fields);
        const writes = getModuleFieldIndex(program).writesByField.get(name);
        if (writes) for (const write of writes) {
          const receiver = memberWriteReceiverPath(write);
          if (!receiver?.node) continue;
          const target = resolveRuntimeExpression(receiver);
          if (!target?.node || !t.isMemberExpression(target.node) && !t.isOptionalMemberExpression(target.node)) continue;
          const owner = writeTargetClassPath(target.get('object'), false);
          if (!owner || writeNeverRuns({ write: write.node, usagePath: write, adapter: getDecisionAdapter() })) continue;
          const key = target.node.computed ? resolveComputedKeyName(target.node.property, target.scope) : getKeyName(target.node.property);
          if (!fields.has(key)) fields.set(key, new Set());
          fields.get(key).add(owner.node);
        }
      }
      for (const key of [field, null]) if (fields.has(key)) owners.push(fields.get(key));
    }
    return owners;
  }

  // Is there an observable write into this class slot? The rescue for a bailed scan,
  // so it enumerates the same surfaces the full collector does - own body AND every enumerable
  // subclass (an inherited slot is written by `this.<slot> = ...` in a descendant too), plus every
  // module write whose RECEIVER reaches this slot ON ITS OWN PLANE - the class itself for a static
  // one, the prototype or an instance for an instance one. the receiver is resolved
  // rather than name-matched because an alias (`const D = C; D.m = ...`) makes the class-binding
  // closure unenumerable - exactly the case that bailed the full scan, so its name set is known to
  // be incomplete. asks the shared module write index directly rather than the candidate folder:
  // the question is whether a write EXISTS, even when the full writer set is not enumerable
  function slotWriteSeen(member, fieldName, descriptorOnly = false) {
    const classPath = member.parentPath.parentPath;
    const program = findProgramPath(classPath);
    if (!program) return false;
    const descendants = collectClassDescendantPaths(classPath, program);
    const owners = descendants?.paths ?? [classPath];
    if (!descriptorOnly) for (const owner of owners) {
      const out = [];
      const index = member.node.static ? getStaticMethodThisWrites(owner) : getInstanceMethodThisWrites(owner);
      if (!appendThisWritesFor(index, fieldName, out) || out.length) return true;
    }
    const ownerNodes = new Set(owners.map(owner => owner.node));
    const writes = getModuleFieldIndex(program).writesByField;
    for (const writePath of [...writes.get(fieldName) ?? [], ...writes.get(null) ?? []]) {
      if (descriptorOnly && writePath.node.type !== 'CallExpression') continue;
      const receiver = memberWriteReceiverPath(writePath);
      if (!receiver?.node) continue;
      // `this.<slot>` receivers are the this-writes index's job, already asked above
      if (t.isThisExpression(unwrapRuntimeExpr(receiver.node))) continue;
      if (ownerNodes.has(writeTargetClassPath(receiver, member.node.static)?.node)) return true;
    }
    return false;
  }

  // Object-side callable write guard. Calls and accessor reads require a closed receiver and an
  // unchanged slot; regular value reads use the field fact and can enumerate replacement values.
  function callableSlotReassigned(objectPath, memberNode, fieldName) {
    return memoize(
      objectFnPropWriteCache,
      memberNode,
      () => {
        // prop=null reuses the missing-field collector shape: writes only, no init
        const writes = collectObjectFieldCandidates(objectPath, null, fieldName);
        return !writes || writes.length > 0;
      },
    );
  }

  // per-(objectExpression, fieldName) sentinel for the missing-prop cache slot. interned so
  // repeat queries reuse the same key
  function missingFieldSentinel(objectNode, fieldName) {
    let inner = objectFieldMissingSentinels.get(objectNode);
    if (!inner) objectFieldMissingSentinels.set(objectNode, inner = new Map());
    let sentinel = inner.get(fieldName);
    if (!sentinel) inner.set(fieldName, sentinel = {});
    return sentinel;
  }

  // gather every value that could flow into `fieldName` on `objectPath` via the unified
  // candidate collector. null signals "unknown writer set" (exported binding, anonymous
  // literal with an unsupported leak shape, or aliasing through unenumerable channels) -
  // caller treats as no inference. unlike class-side, object-literal aliasing is enumerated
  // through scope references, so trace-through-alias writes are folded into the union too.
  // closure builder's post-build check also catches the export case, so a null closure
  // subsumes both the export early-bail AND in-walk leak detection.
  // `prop` null = missing-field case: no initializer; both own-this and external writes contribute
  function collectObjectFieldCandidates(objectPath, prop, fieldName, valueRead = false) {
    const closure = computeObjectAliasClosure(objectPath, valueRead);
    if (!closure) return null;
    return collectFieldCandidates({
      initPath: prop && (t.isObjectMethod?.(prop.node) ? methodFnPath(prop) : prop.get('value')),
      // run the inside-method `this.<field> = ...` scan even when the field is NOT a declared
      // own property: a method (`{ poison(){ this.data = "s" }, read(){ this.data.at(0) } }`)
      // can write a field that never appears as an own property, and that write must join the
      // candidate union exactly like an external `<binding>.<field> = ...` write does. without
      // it the read narrows off the external-write-only set and mis-emits an element-specialized
      // polyfill for a value the method already reassigned to an incompatible type
      internalThisScan: candidates => appendThisWritesFor(getInstanceMethodThisWrites(objectPath), fieldName, candidates),
      anchor: objectPath,
      programWritesPush: (program, candidates) => {
        const bound = getClosureTemporalBound(closure, program);
        foldExternalWrites({ fieldName, predicate: p => isReceiverInClosure(p, closure), bound, program, out: candidates });
      },
    });
  }

  // commonType-fold skipping nullable/never; collapse to null once union-incompatible so the
  // caller asks the separate dispatch-family projection. a skipped nullish candidate is an
  // observed nullish WRITE - the field may hold it at runtime - so the fold survivor is
  // marked for the logical truthy-fold gate; a `never` candidate carries no runtime value
  function foldNonNullableCommon(values) {
    let result = null;
    let droppedNullish = false;
    for (const value of values) {
      const cand = value?.node ? resolveNodeType(value) : null;
      if (!cand) return null;
      if (isNullableOrNever(cand)) {
        droppedNullish ||= cand.type !== 'never';
        continue;
      }
      result = result === null ? cand : commonType(result, cand);
      if (result === null) break;
    }
    return result && droppedNullish ? result.mark('mayBeNullish') : result;
  }

  // shared shape predicates for `<expr>.<field> = ...` / `<expr>.<field>++` writes -
  // see `./class-member-shapes.js`. `memberWriteFieldName` accepts literal-string / -number
  // computed keys (`o['items']`, `o[0]`) via `getKeyName`, and scoped constants through the
  // shared key resolver; unresolved keys stay null. `writePathContributedValue` retains
  // the RHS path for `=` and an opaque null contribution for compound / update writes.
  const { memberWriteFieldName, writePathContributedValue } =
    createMemberWriteShape({ t, getKeyName, resolveComputedKeyName });

  // An inline installed body can join the existing this-write index when it neither exposes
  // its receiver nor installs further dispatchable bodies. Unknown keys or values keep the
  // holder open. Reuse both body scans and cache the verdict across all field queries.
  let scannedMethodInstallCache = { assignments: new WeakMap(), bodies: new WeakMap() };
  function scannedMethodInstall(assignPath) {
    if (assignPath?.node?.type !== 'AssignmentExpression' || assignPath.node.operator !== '=') return null;
    const fn = peelSkippableWrapperPath(assignPath.get('right'));
    if (!t.isFunctionExpression(fn?.node) && !t.isArrowFunctionExpression(fn?.node)) return null;
    const target = memberWriteTargetPath(assignPath);
    if (!t.isMemberExpression(target?.node)) return null;
    const key = memberWriteFieldName(target.node, target.scope);
    if (!key || key === '__proto__' || key === 'prototype') return null;
    return memoize(
      scannedMethodInstallCache.assignments,
      assignPath.node,
      () => scannedMethodBody(fn) ? target.get('object') : null,
    );
  }

  // The shared body proof for installations and calls through named writers. Receiver
  // handouts, wildcard writes and further callable/prototype installs keep the slot open.
  function scannedMethodBody(fn) {
    return memoize(scannedMethodInstallCache.bodies, fn.node, () => {
      if (scanThisNodes(fn.node)) return false;
      const writes = buildThisWritesIndex([fn]);
      if (writes.has(WILDCARD_THIS_WRITE)) return false;
      for (const [name, values] of writes) {
        const mayInstall = name === '__proto__' || name === 'prototype' ? prototypeValueMayDispatch : valueMayBeCallable;
        if (values.some(value => !value?.node || mayInstall(unwrapRuntimeExpr(value.node), true))) return false;
      }
      return true;
    });
  }

  // A this-write in an installed function belongs to the receiver of the installation.
  // Arrows inherit that receiver; a nested class or ordinary function ends the lookup.
  function installedMethodWriteReceiver(writePath) {
    for (let path = writePath.parentPath; path; path = path.parentPath) {
      if (t.isClass(path.node)) return null;
      if (!t.isFunction(path.node) || t.isArrowFunctionExpression(path.node)) continue;
      return scannedMethodInstall(peelTransparentExprAncestorPath(path).parentPath);
    }
    return null;
  }

  // walk method bodies and parameters once and build a Map<fieldName, (valuePath | null)[]> of every `this.<X> = Y`
  // / `++this.<X>` / `delete this.<X>` change contained within. lets per-field candidate scans become O(1)
  // lookups instead of O(N field) full method walks. scan bodies and parameters separately
  // so adapters that visit roots do not fire the function-skip rule on the method itself.
  // StaticBlock has `body: Statement[]` directly on the node and is traversed in-place.
  // `this`-receiver check peels Paren / TS_EXPR_WRAPPERS so `(this).x = Y` and
  // `(this as any).x = Y` resolve identically to bare `this.x = Y`. arrow expression-body
  // class fields (`class C { f = () => this.x = "y" }`) need explicit root-visit because
  // `path.traverse` only walks descendants - the body IS the AssignmentExpression and
  // would be skipped without the post-traverse root handle
  function buildThisWritesIndex(methodPaths) {
    const index = new Map();
    function handle(p) {
      const target = memberWriteTargetPath(p).node;
      // accept both `this.<field>` and `super.<field>` LHS - in a subclass method
      // `super.field = Y` targets the BASE class's field slot. callers that aggregate
      // descendants' write sets (resolveClassFieldType) need those super-writes folded
      // into the base's flow union, else subclass writes through super silently drop
      const recvType = unwrapRuntimeExpr(target?.object)?.type;
      if (recvType !== 'ThisExpression' && recvType !== 'Super') return;
      const fieldName = memberWriteFieldName(target, p.scope);
      // a DYNAMIC computed write (`this[k] = v`) names no fixed slot - it can land on ANY field,
      // so no per-field narrow survives it. record it once as a wildcard the per-field lookup
      // consults; dropping it (the previous behaviour) left every field narrowed to its
      // initializer while the runtime value could already be foreign
      if (!fieldName) {
        if (target?.computed) index.set(WILDCARD_THIS_WRITE, true);
        return;
      }
      let values = index.get(fieldName);
      if (!values) index.set(fieldName, values = []);
      values.push(writePathContributedValue(p));
    }
    // a destructuring-assignment LHS (`({ v: this.x } = src)`) or for-of/for-in head
    // (`for (this.x of it)`) writes `this.x` to an opaque destructure / iteration value, but the
    // member never appears as a bare assignment LHS. route each write-target member through
    // `handle` (its bare-member branch contributes `unknown`, widening the flow) so an internal
    // `this`-write in external write shape isn't silently dropped
    function handleAssignment(p) {
      const leftType = p.node.left?.type;
      if (leftType === 'ObjectPattern' || leftType === 'ArrayPattern') forEachPatternWriteMember(p.get('left'), handle);
      else handle(p);
    }
    // run the this-write scan over a sub-path: traverse descendants, then handle the root itself
    // (an expression-bodied arrow / a computed key that IS the assignment - neither visited by
    // `traverse`, which walks descendants only)
    function scanForThisWrites(target, parameter = false) {
      if (!target?.node) return;
      target = anchorPathScope(target);
      const decorators = parameter && target.node.decorators;
      target.traverse(decorators?.length ? {
        ...visitors,
        Decorator(p) { if (decorators.includes(p.node)) p.skip(); },
      } : visitors);
      if (target.node.type === 'AssignmentExpression') handleAssignment(target);
      else if (target.node.type === 'UpdateExpression' || isDeleteTarget(target.node)) handle(target);
    }
    // sub-paths of a skipped this-rebinding node that STILL evaluate in the outer `this`: a babel
    // `ObjectMethod` computed key (estree splits the method into Property + FunctionExpression, so
    // its key is already reached by the normal walk), and a class's definition-time slots - its
    // heritage (`extends (this.x=1, Base)`), every decorator (class, member and parameter alike)
    // and every computed key, per the shared slot canon. field / method bodies and static-field
    // values rebind `this`, so they stay pruned
    function outerThisKeyPaths(p) {
      const { node } = p;
      if (node.type === 'ObjectMethod') return node.computed ? [p.get('key')] : [];
      if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') return classDefinitionTimePaths(p);
      return [];
    }
    // skip ANY function-shaped sub-tree whose body rebinds `this`: FunctionDeclaration /
    // Expression / ObjectMethod / class wrappers. nested ClassMethod / ClassPrivateMethod /
    // MethodDefinition are reached only through their enclosing Class node, which is
    // already in the skip set, so they don't need explicit entries (and adding babel-
    // incompatible ESTree names like `MethodDefinition` crashes babel-traverse).
    // Arrow functions inherit outer `this`, so they're NOT skipped
    const visitors = {
      'FunctionDeclaration|FunctionExpression|ObjectMethod|ClassDeclaration|ClassExpression'(p) {
        p.skip();
        for (const keyPath of outerThisKeyPaths(p)) scanForThisWrites(keyPath);
      },
      AssignmentExpression: handleAssignment,
      UpdateExpression: handle,
      UnaryExpression(p) { if (isDeleteTarget(p.node)) handle(p); },
      // `for (this.x of/in ...)` rebinds `this.x` each iteration; a VariableDeclaration head
      // binds a fresh local (not a member write), so skip it
      'ForOfStatement|ForInStatement'(p) {
        if (p.node.left.type !== 'VariableDeclaration') forEachPatternWriteMember(p.get('left'), handle);
      },
    };
    for (const path of methodPaths) {
      if (!path?.node) continue;
      // a CLASS-valued field initializer rebinds `this` inside its body (a class has a
      // `.body` slot, so the function-like unwrap below would wrongly descend INTO the
      // inner ClassBody, bypassing the class-skip visitor). only its heritage / computed
      // keys evaluate with the owner's `this` - same rule as a class met mid-scan
      if (path.node.type === 'ClassDeclaration' || path.node.type === 'ClassExpression') {
        for (const keyPath of outerThisKeyPaths(path)) scanForThisWrites(keyPath);
        continue;
      }
      // Defaults and computed pattern keys run with the method's receiver too; only the
      // parameter's own decorators evaluate with the outer receiver.
      for (const param of path.node.params ? path.get('params') : []) scanForThisWrites(param, true);
      // function-like roots scan their body; a StaticBlock or a raw non-fn field
      // initializer value (no `.body` slot) scans as-is
      scanForThisWrites(path.node.type === 'StaticBlock' || !path.node.body ? path : path.get('body'));
    }
    return index;
  }

  // cached this-writes index for the owner's instance methods (non-static class methods +
  // object-literal methods). a class with N fields would otherwise re-walk all methods N
  // times via per-field scans; one-time index build + per-field Map.get is O(M*B) instead
  // of O(N*M*B). cache by owner node identity (class or object literal AST node)
  let instanceMethodThisWritesCache = new WeakMap();
  function getInstanceMethodThisWrites(ownerPath) {
    return memoize(instanceMethodThisWritesCache, ownerPath.node, () => buildThisWritesIndex(ownerMethodFns(ownerPath)));
  }

  // cached this-writes index for the class's static surface (static methods + StaticBlocks).
  // mirrors `getInstanceMethodThisWrites` shape; separate cache because static methods scan
  // a different method set than instance methods on the same class
  let staticMethodThisWritesCache = new WeakMap();
  function getStaticMethodThisWrites(classPath) {
    return memoize(staticMethodThisWritesCache, classPath.node, () => buildThisWritesIndex(staticOwnerMethodFns(classPath)));
  }

  // append cached this-write contributions for `fieldName` from `index` to `out`. nullish entry
  // means "no this-write to this field name in the indexed method set" - no-op
  function appendThisWritesFor(index, fieldName, out) {
    // a wildcard write poisons every field of the indexed surface: the scan can no longer
    // enumerate what flows into this slot, which is exactly the "unknown writer set" signal
    if (index.get(WILDCARD_THIS_WRITE)) return false;
    const values = index.get(fieldName);
    if (!values) return true;
    for (const value of values) out.push(value);
    return true;
  }

  // ArrowFunctionExpression / FunctionExpression valued class field: `this.X = ...` writes
  // inside such fields contribute to the field-flow scan exactly like writes inside regular
  // methods. for static fields, `this` at init time IS the class; arrow captures it. for
  // instance fields, `this` at init (inside constructor) IS the instance; arrow captures it.
  // FE-valued is included conservatively - call-site `this` may not be class/instance, but
  // any write that DOES fire under the expected receiver still mutates the field
  function fieldFunctionPath(memberPath) {
    // peel TS casts / parens so a wrapped fn field (`f = (() => ...) as () => void`) is still
    // recognized; return the unwrapped function PATH so the field-flow scan reaches its `.body`
    // and folds the `this.X = ...` writes inside (a raw `value` path would dead-end on `.get('body')`)
    const value = peelSkippableWrapperPath(memberPath.get('value'));
    if (value?.node?.type === 'ArrowFunctionExpression'
      || value?.node?.type === 'FunctionExpression') return value;
    return null;
  }

  // class-static counterpart to `ownerMethodFns`: returns paths whose `this` binds to the
  // class itself - static methods + StaticBlock paths + static fn-valued fields. used by
  // static-field flow scan (instance fields use `ownerMethodFns(classPath)` which excludes
  // static)
  function staticOwnerMethodFns(classPath) {
    const paths = [];
    for (const bodyMember of classBodyMemberPaths(classPath)) {
      // static initialization block - body is a Statement[] array directly on the node;
      // path.traverse() walks the descendants (statements + nested expressions) the same
      // way it walks a method's body; `this` here is the class itself
      if (bodyMember.node?.type === 'StaticBlock') {
        paths.push(bodyMember);
        continue;
      }
      if (!bodyMember.node?.static) continue;
      if (isMethodMember(bodyMember.node)) {
        paths.push(methodFnPath(bodyMember));
        continue;
      }
      if (isPropertyMember(bodyMember.node)) {
        const fnPath = fieldFunctionPath(bodyMember);
        if (fnPath) paths.push(fnPath);
        // non-fn static initializer: `this` is the class - same scan-root rule as the
        // instance branch above
        else if (bodyMember.node.value) paths.push(bodyMember.get('value'));
      }
    }
    return paths;
  }

  // collect every method-function path that owns a `this` binding within the given owner
  // (a Class or an ObjectExpression). class side: non-static class methods (static `this`
  // refers to the class object itself). object side: ObjectMethod (`{m(){}}`) and
  // FunctionExpression-valued properties (`{m: function(){}}`); arrow-valued properties
  // share outer `this` and are excluded. getter shorthand (`get x(){}`) is a property
  // accessor not a write surface for `this.x`, also excluded
  function ownerMethodFns(ownerPath) {
    const methodFns = [];
    if (t.isClass(ownerPath.node)) {
      for (const bodyMember of classBodyMemberPaths(ownerPath)) {
        if (bodyMember.node.static) continue;
        if (isMethodMember(bodyMember.node)) {
          methodFns.push(methodFnPath(bodyMember));
          continue;
        }
        // arrow / FE-valued instance fields: `this` is the instance (captured at constructor
        // run), so internal `this.X = ...` writes mutate the field-flow surface. a NON-fn
        // initializer runs at construction with the same `this` - a buried write inside it
        // (`poison = (this.items = "s")`) mutates the surface exactly like a constructor
        // write, so its raw value path joins the scan roots
        if (isPropertyMember(bodyMember.node)) {
          const fnPath = fieldFunctionPath(bodyMember);
          if (fnPath) methodFns.push(fnPath);
          else if (bodyMember.node.value) methodFns.push(bodyMember.get('value'));
        }
      }
    } else if (t.isObjectExpression(ownerPath.node)) {
      for (const propPath of cachedContainerPaths(ownerPath, 'properties')) {
        const propNode = propPath.node;
        if (!propNode || t.isSpreadElement(propNode)) continue;
        // getters DO contribute writes to OTHER fields: `get foo() { this.bar = "x"; ... }`
        // reads `foo` but side-effects `bar`. skipping getters would lose these writes,
        // narrowing `bar` on a stale init type. mirror class-side which includes getters via
        // `isMethodMember`. only setter ARGUMENT-named field doesn't matter for THIS-write
        // detection (setter body still scans `this.<other> = Y` writes the same way)
        if (t.isObjectMethod?.(propNode)) {
          methodFns.push(methodFnPath(propPath));
          continue;
        }
        if (t.isObjectProperty?.(propNode)) {
          // peel TS casts / parens like the class-side field path - a cast-wrapped writer
          // (`m: (function () { this.field = X; }) as Handler`) still owns an object-bound
          // `this`; arrows stay excluded (they capture the OUTER this, not the object)
          const value = peelSkippableWrapperPath(propPath.get('value'));
          if (t.isFunctionExpression?.(value?.node)) methodFns.push(value);
        }
      }
    }
    return methodFns;
  }

  function reset() {
    scannedMethodInstallCache = { assignments: new WeakMap(), bodies: new WeakMap() };
    classFieldTypeCache = [new WeakMap(), new WeakMap()];
    classFnFieldWriteCache = [new WeakMap(), new WeakMap()];
    objectFieldCaches = {
      slots: [new WeakMap(), new WeakMap(), new WeakMap(), new WeakMap()],
      missing: new WeakMap(),
      calls: [new WeakMap(), new WeakMap()],
      callables: new WeakMap(),
    };
    objectFnPropWriteCache = new WeakMap();
    objectFieldMissingSentinels = new WeakMap();
    instanceMethodThisWritesCache = new WeakMap();
    staticMethodThisWritesCache = new WeakMap();
  }

  return {
    scannedMethodInstall,
    installedMethodWriteReceiver,
    resolveClassFieldType,
    classCallableSlotReassigned,
    parameterPropertyMayChange(member, name) {
      const owner = member.parentPath.parentPath;
      if (classBindingName(owner)) {
        const values = collectClassFieldCandidates(member, name, true);
        return values?.length !== 1;
      }
      const program = findProgramPath(owner);
      return !program || getClassInstanceClosure(owner, program, true) === null || slotWriteSeen(member, name);
    },
    callableSlotReassigned,
    resolveObjectFieldFlow,
    staticFieldShadowable,
    classNamespaceDeclares,
    externalFieldWriters,
    instanceMemberShadowable,
    thisAnchorIsProvable,
    ownerMethodFns,
    staticOwnerMethodFns,
    reset,
  };
}
