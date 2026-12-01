// Type-fold + tuple-resolution helpers. consolidates:
//   - tuple structural ops (`rebuildTupleElements` / `tupleAsArrayType` / `resolveParametersParams` /
//     `findTupleElement`) - cross-dialect tuple AST traversal + Parameters / ConstructorParameters
//     dispatch, over the member peels `helpers/ast-patterns.js` owns (`unwrapTupleMember` /
//     `isTupleRestElement` / `tupleElements`)
//   - type equality + commonType fold (`typesEqual` / `innersEqual` / `commonType`) - outer
//     constructor match + inner equality probe; commonType strips inner on mismatch
//   - nullable / never predicates (`isNullableOrNever` / `isNullableOrNeverAnnotation`)
//   - unified fold (`foldTypes` / `foldUnionTypes` / `foldIntersectionTypes`) - union / inter-
//     section / tuple member folding with classify-based BAIL / SKIP / FOLD semantics
//   - resolved-side tuple folding (`resolveTupleInner`) - tuple elements -> common inner via
//     the unified fold path with `isTupleRestElement` distribution
//   - annotation-context resolvers (`resolveAnnotationInContext` /
//     `resolveNonNullableAnnotation`) - utility-type aware annotation resolution that honours
//     the caller's type-param map; the non-nullable variant strips null / undefined / never
//
// Cluster is instantiated early (between known-globals and type-expansion) so its outputs
// flow into every downstream cluster as direct destructure refs. forward-declared let
// thunks cover late cluster outputs (`extractElementAnnotation` from element-types,
// `resolveTypeQueryBinding` from type-query, `peelStructurePreservingWrapper` from awaited)
// and the factory `let` chain (`resolveTypeAnnotation` / `substituteTypeParams` /
// `applySubst` / `applyAliasSubstDeep`).
import {
  MAX_DEPTH,
  MAX_LITERAL_UNION_MEMBERS,
  NULLABLE_NEVER_ANNOTATIONS,
  TOP_ARGUMENT,
  UNKNOWN_ARGUMENT,
  $Object,
  $Primitive,
  literalMembers,
  dropLeadingThisParam,
  hasLeadingThisParam,
  isTypeObject,
} from './base.js';
import {
  composeModifierDeltas,
  constructorSignatures,
  isUnionType,
  modifierWrapperDelta,
  topKeywordAnnotationKind,
  typeRefName,
  unionAnnotationOf,
  withMemberModifiers,
} from './ast-shapes.js';
import {
  getTypeArgs,
  isTupleRestElement,
  tupleBounds,
  tupleElements,
  unwrapTupleMember,
} from '../helpers/ast-patterns.js';

export function createTypeFolding({
  t,
  resolveRuntimeExpression,
  effectiveParam,
  functionTypeParams,
  resolveInnerType,
  substituteTypeParams,
  applySubst,
  applyAliasSubstDeep,
  peelStructurePreservingWrapper,
  followTypeAliasChain,
  swapAliasToTSTypeQueryWithSubst,
  extractElementAnnotation,
  resolveTypeQueryBinding,
  pickLastAmbientOverload,
  buildCallSiteSubst,
  buildParentClassSubst,
  findClassPathForTypeReference,
  peelTSParenthesized,
  unwrapTypeAnnotation,
}) {
  // rebuild tuple AST with elements mapped through `mapper`. preserves the dialect's element
  // slot name (TS: elementTypes, Flow: types) so downstream consumers see the same shape
  function rebuildTupleElements(node, mapper) {
    const slot = node.elementTypes ? 'elementTypes' : 'types';
    return { ...node, [slot]: node[slot].map(mapper) };
  }

  // Keep the positional evidence used by conditionals separately from the common dispatch family.
  // empty tuple -> Array<null> (no inner). shared by resolveTypeAnnotation,
  // substituteTypeParams, resolveAwaitedAnnotation - same shape, different per-element resolver
  function tupleAsArrayType(node, resolver) {
    const elements = tupleElements(node) ?? [];
    const values = elements.map(element => {
      const member = unwrapTupleMember(element);
      const annotation = member.type === 'TSOptionalType' ? member.typeAnnotation : member;
      const top = topKeywordAnnotationKind(annotation);
      return top ? top === 'any' ? TOP_ARGUMENT : UNKNOWN_ARGUMENT : resolver(annotation);
    });
    const bounds = tupleBounds(elements, undefined, (_, index) => values[index]?.tuple);
    let positions = [];
    let rest = -1;
    const families = values.map((value, index) => {
      if (!isTupleRestElement(elements[index])) {
        const optional = elements[index].optional || elements[index].type === 'TSOptionalType';
        const slot = optional && isTypeObject(value) ? value.mark('mayBeNullish') : value;
        positions?.push(slot);
        return slot;
      }
      const nested = value?.tuple;
      const inner = resolveInnerType(value);
      if (positions && nested && nested.rest < 0 && nested.slots && positions.length + nested.slots.length <= MAX_DEPTH) {
        positions.push(...nested.slots);
      } else if (!nested && rest < 0 && positions && value?.constructor === 'Array') {
        rest = positions.length;
        // Dispatch drops bottom and top element types; assignability still distinguishes them.
        const position = value.innerUnconstrained
          ? value.innerUnknown ? UNKNOWN_ARGUMENT : TOP_ARGUMENT
          : inner ?? value.droppedInner;
        positions.push(position);
      } else positions = null;
      return inner;
    });
    const inner = families.length === 1 && bounds.min === 1 ? families[0]
      : foldUnionTypes(families, slot => isTypeObject(slot) ? slot : null);
    const box = new $Object('Array');
    return (elements.length ? elementContainerType(box, null, inner) : box).withTuple({ ...bounds, rest, slots: positions });
  }

  // a container built from ONE written element argument, with the confession its absence owes.
  // An inner-less box is what a BARE container has, and a bare one means `Array<any>` - it matches
  // whatever the other side carries. A WRITTEN argument that resolved to nothing leaves the same
  // hole and must not be read that way: two of them compare EQUAL and answer TRUE where tsc weighs
  // the shapes themselves and answers FALSE. A top keyword written there is the one exception - it
  // really does say what the bare shorthand says. Every spelling of one container goes through
  // here, or the marker holds for `Array<X>` and not for the `X[]` the same type is also written as
  function elementContainerType(box, argNode, inner) {
    // the element slot takes no `never` / nullish hint - nothing dispatches on one - so the RAW
    // resolution arrives here and the drop happens in the one place that can also record it. Handed
    // the filtered one instead, the level looks like the hole an unreadable argument leaves, and
    // `Array<never>`, which extends every array, was weighed as one that extends none
    const resolved = isTypeObject(inner) ? inner : null;
    // a hint STRING is the other thing this slot holds; anything else that arrives is no element at
    // all - a cyclic type-param default (`Self<T = T[]>`) leaks its raw ANNOTATION through the subst
    // map as a resolved value, and an AST node in the slot poisons every reader below
    const kept = safeInnerType(inner) ?? (resolved || typeof inner !== 'string' ? null : inner);
    if (kept) return new $Object(box.constructor, kept);
    if (resolved) return box.withDroppedInner(resolved);
    const top = topKeywordAnnotationKind(argNode);
    if (!top) return box.mark('innerElided');
    const unconstrained = box.mark('innerUnconstrained');
    return top === 'any' ? unconstrained : unconstrained.mark('innerUnknown');
  }

  // params list of the function/class referenced by `Parameters<typeof fn>` /
  // `ConstructorParameters<typeof Cls>`. classes without an own constructor inherit - walk
  // `extends` chain until own params (plain function) or a `constructor` method surface
  // the signature a signature-reading utility's first argument NAMES, plus the binding its alias hop
  // carries. `Parameters` / `ConstructorParameters` / `ThisParameterType` all begin here and differ
  // only in which slot they take afterwards - holding the walk in one place is what stops them
  // drifting apart about which spellings they understand, which they already did once
  function utilityArgumentSignature(typeRef, scope) {
    const arg = getTypeArgs(typeRef)?.params?.[0];
    const peeled = peelTSParenthesized(unwrapTypeAnnotation(arg));
    const chain = followTypeAliasChain(peeled, scope);
    const argQuery = swapAliasToTSTypeQueryWithSubst(peeled, scope, chain);
    return { arg: argQuery, signature: peelTSParenthesized(chain.node ?? peeled), subst: chain.subst };
  }

  // The tuple holds parameter declarations. Substitute in their annotation slots, including rest.
  function instantiatedParameters(params, subst) {
    const runtime = dropLeadingThisParam(params);
    if (!runtime) return runtime;
    return runtime.map(slot => {
      const { param } = effectiveParam(slot);
      if (!param?.typeAnnotation) return slot;
      // Parameter properties and initializers wrap the annotated slot in a constructor.
      // Parameters<> observes just that slot, with an initializer making it optional.
      const wrapper = slot.type === 'TSParameterProperty' ? slot.parameter : slot;
      if (param === slot && !subst) return slot;
      return {
        ...param,
        optional: param.optional || wrapper.type === 'AssignmentPattern',
        typeAnnotation: applyAliasSubstDeep(param.typeAnnotation, subst),
      };
    });
  }

  function resolveParametersParams(typeRef, scope) {
    const name = typeRefName(typeRef);
    if (name !== 'Parameters' && name !== 'ConstructorParameters') return null;
    // an INLINE signature - or an alias to one - carries its params right here; the `typeof` lane
    // below is the indirection, not the requirement. each name takes the signature kind it is
    // defined over (`Parameters` a CALL signature, `ConstructorParameters` a construct one), so a
    // crossed spelling stays unresolved instead of answering off the wrong shape
    const { arg, signature: inline, subst: aliasSubst } = utilityArgumentSignature(typeRef, scope);
    const inlineKind = name === 'Parameters' ? 'TSFunctionType' : 'TSConstructorType';
    if (inline?.type === inlineKind || (name === 'Parameters' && inline?.type === 'FunctionTypeAnnotation')) {
      return instantiatedParameters(functionTypeParams(inline), aliasSubst);
    }
    if (arg?.type !== 'TSTypeQuery') return null;
    // overloaded `typeof fn`: select the LAST ambient head's params (TS canonical signature),
    // matching ReturnType's selection. no-op for classes / non-overloaded subjects
    let current = pickLastAmbientOverload(resolveTypeQueryBinding(arg, scope), arg, scope);
    let subst = current?.node && buildCallSiteSubst(current.node, arg, scope);
    let depth = MAX_DEPTH;
    while (depth-- && current?.node) {
      // `Parameters<typeof fn>` drops the leading `this` pseudo-param (TS-level), so the tuple index
      // aligns with the runtime params - return the this-dropped list (no-op for ctors, which can't
      // declare `this`)
      const ctor = current.node.params ? null : constructorSignatures(current.node).at(-1);
      const params = current.node.params ?? ctor?.params;
      if (params) return instantiatedParameters(params, subst);
      if (!t.isClass(current.node) || !current.node.superClass) return null;
      const child = current;
      const superClassPath = current.get('superClass');
      const superNode = superClassPath.node;
      // an ambient `declare class` parent has no runtime value: babel's `resolveRuntimeExpression`
      // hands back the bare `extends` identifier UNRESOLVED (oxc resolves it to the class). when the
      // runtime lookup doesn't reach an actual class, recover the ambient parent via a TYPE-level
      // lookup of the bare identifier so the ConstructorParameters element type stays parser-consistent
      const runtimeSuper = resolveRuntimeExpression(superClassPath);
      if (runtimeSuper && t.isClass(runtimeSuper.node)) current = runtimeSuper;
      else if (superNode?.type === 'Identifier') {
        // anchor the TYPE lookup at the CLASS's own scope, like the runtime lookup one line above:
        // the caller's `scope` is the `ConstructorParameters<>` reference site, where the super name
        // may be shadowed by an unrelated declaration
        current = findClassPathForTypeReference(
          { type: 'TSTypeReference', typeName: superNode },
          superClassPath.scope ?? scope,
        );
      } else current = runtimeSuper;
      if (current?.node) subst = buildParentClassSubst(child, current, subst, child.scope);
    }
    return null;
  }

  // the `this` pseudo-param TYPE annotation node of the function `ThisParameterType<typeof fn>` targets,
  // null when the subject declares no explicit `this`, undefined when no subject is found - a receiver
  // nothing is known about, which must not read as one known to have no `this`. mirrors
  // resolveParametersParams' typeof -> function-node resolution (same last-ambient-overload selection)
  // but KEEPS the leading `this` slot instead of dropping it, so the receiver type
  // (`function f(this: number[])` -> `number[]`) resolves
  function resolveThisParamAnnotation(typeRef, scope) {
    if (typeRefName(typeRef) !== 'ThisParameterType') return undefined;
    // the same walk the parameter-list twin above runs - shared so the two cannot disagree about
    // which spellings they understand
    const { arg, signature, subst: aliasSubst } = utilityArgumentSignature(typeRef, scope);
    if (signature?.type === 'TSFunctionType' || signature?.type === 'FunctionTypeAnnotation') {
      const params = functionTypeParams(signature);
      const thisParam = hasLeadingThisParam(params) ? params[0] : null;
      const annotation = thisParam?.typeAnnotation ?? null;
      return annotation && aliasSubst ? applyAliasSubstDeep(annotation, aliasSubst) : annotation;
    }
    const current = arg?.type === 'TSTypeQuery' ? pickLastAmbientOverload(resolveTypeQueryBinding(arg, scope), arg, scope) : null;
    if (!current?.node) return undefined;
    const { params } = current.node;
    if (!hasLeadingThisParam(params)) return null;
    const annotation = params[0].typeAnnotation;
    return annotation ? applyAliasSubstDeep(annotation, buildCallSiteSubst(current.node, arg, scope)) : null;
  }

  // a tuple slot's own `?` already arrives as a source-level TSOptionalType, so an ABSENT wrapper
  // delta must leave the annotation alone - only an explicit `Partial<>` / `Required<>` speaks
  function withTupleElementDelta(annotation, modifiers) {
    return modifiers?.optional === undefined
      ? annotation : withMemberModifiers(annotation, { optional: modifiers.optional });
  }

  function findTupleElement(objectType, index, scope, depth = 0, lookupRest = null, modifiers = null) {
    // a modifier wrapper over a TUPLE changes its elements' optionality exactly as it changes an
    // object's members (`Partial<[A, B]>` is `[A?, B?]`), and both peels below make the wrapper
    // invisible - accumulate the delta the same way the member walk does
    while (true) {
      // self-recursive alias behind a structure-preserving wrapper (`type R<T> = Readonly<R<T>>;
      // R<number>[0]`) re-enters with a FRESH followTypeAliasChain on each peel, escaping that
      // function's own cycle guard - cap depth here so it bails to null instead of overflowing
      if (index < 0 || depth > MAX_DEPTH) return null;
      // peel BEFORE alias chain catches direct `Readonly<[T, U]>` indexing. mirrors
      // `findTypeMember`'s peel-then-follow-then-peel pattern
      const peeledBefore = peelStructurePreservingWrapper(objectType, scope);
      if (peeledBefore) {
        modifiers = composeModifierDeltas(modifiers, modifierWrapperDelta(objectType));
        objectType = peeledBefore;
        depth += 1;
        continue;
      }
      // follow alias chain BEFORE the Parameters check so `type P = Parameters<typeof fn>;
      // P[0]` reaches the Parameters branch - `resolveParametersParams` matches by typeRefName
      // and would see "P" instead of "Parameters" without the alias walk
      const { node: aliased, subst } = followTypeAliasChain(objectType, scope);
      const target = aliased ?? objectType;
      // `Parameters<typeof fn>[N]` / `ConstructorParameters<typeof Cls>[N]` - N-th param's
      // annotation; rest param unwraps `T[]` -> T and covers every index >= its position.
      // alias subst applies if the resolved annotation references type-params of the alias.
      // `applyAliasSubstDeep` is a no-op when `subst` is null, so direct call covers both
      // alias-walked and direct-Parameters cases without a guard
      const params = resolveParametersParams(target, scope);
      if (params) {
        for (let i = 0; i < params.length; i++) {
          const { param, isRest } = effectiveParam(params[i]);
          // `Parameters<typeof f>[N]` of an optional param is `T | undefined` - the flag sits on
          // the param node, so the tuple element has to carry it forward like a member does
          const annotation = withMemberModifiers(
            param?.typeAnnotation?.typeAnnotation,
            { optional: Boolean(param?.optional || params[i].type === 'AssignmentPattern') },
          );
          if (!isRest && i === index) return withTupleElementDelta(applyAliasSubstDeep(annotation, subst) ?? null, modifiers);
          if (isRest && i <= index) {
            if (lookupRest) {
              return lookupRest({ objectType: applyAliasSubstDeep(annotation, subst), key: index - i, scope, depth: depth + 1, modifiers });
            }
            const element = findTupleElement(annotation, index - i, scope, depth + 1)
              ?? extractElementAnnotation(annotation, scope, depth + 1);
            return withTupleElementDelta(applyAliasSubstDeep(element, subst) ?? null, modifiers);
          }
        }
        return null;
      }
      // peel AFTER follow handles `type X = Readonly<[T, U]>; X[0]` (wrapper hidden one
      // level deeper through the alias). without the second peel numeric indexing falls
      // through to generic `_at`
      const peeledAfter = peelStructurePreservingWrapper(target, scope);
      if (peeledAfter) {
        modifiers = composeModifierDeltas(modifiers, modifierWrapperDelta(target));
        objectType = applySubst(peeledAfter, subst);
        depth += 1;
        continue;
      }
      if (target.type !== 'TSTupleType' && target.type !== 'TupleTypeAnnotation') return null;
      const elements = tupleElements(target);
      if (!elements?.length) return null;
      // direct hit: [string, ...number[]][0] -> string, [string, ...number[]][1] -> number.
      // rest element NOT at the last position (`[...string[], number][1]` leading;
      // `[string, ...number[], boolean][2]` middle) makes positional indexing semantically
      // ambiguous - the rest's runtime length is unknown, so any index at or past the rest
      // position could be either the rest's element type or a later fixed element. A value read
      // can use their common family; an exact type lookup cannot. Trailing rest stays positional: indices before
      // the rest hit fixed slots, indices at-or-past extend the rest's element type
      const restIndex = elements.findIndex(isTupleRestElement);
      if (restIndex !== -1 && restIndex !== elements.length - 1 && index >= restIndex) {
        if (!lookupRest) return null;
        // A value read after a variable spread can narrow when every possible slot agrees.
        const possible = elements.slice(restIndex).map(item => isTupleRestElement(item)
          ? extractElementAnnotation(unwrapTupleMember(item), scope, depth + 1) : unwrapTupleMember(item));
        return possible.every(Boolean) ? withTupleElementDelta(applyAliasSubstDeep(unionAnnotationOf(possible), subst), modifiers) : null;
      }
      const element = index < elements.length ? elements[index]
        // beyond tuple length: fall back to rest element if present - [string, ...number[]][5] -> number
        : isTupleRestElement(elements.at(-1)) ? elements.at(-1) : null;
      if (!element) return null;
      const memberNode = isTupleRestElement(element)
        ? extractElementAnnotation(unwrapTupleMember(element), scope, 0) : unwrapTupleMember(element);
      if (!memberNode) return null;
      // deep subst so generic args reach nested shapes: `Pair<T> = [T[], string]` / `Pair<number>[0]` -> `number[]`
      return withTupleElementDelta(applyAliasSubstDeep(memberNode, subst), modifiers);
    }
  }

  // resolve a type-arg annotation honoring the caller's generic-substitution map when present,
  // so utility-type params (`Awaited<T>`, `Extract<T,U>`, etc.) and deep union members bind
  // against the caller's T/U instead of collapsing to null on raw parameter refs. the absent-map
  // degrade belongs to the substitution lane itself, which hands the decl-cycle guard on rather
  // than restarting it empty - a second copy of that fork here dropped the guard at every hop
  function resolveAnnotationInContext({ node, scope, depth, typeParamMap, seen }) {
    return substituteTypeParams(node, typeParamMap, scope, depth + 1, seen);
  }

  function typesEqual(a, b) {
    return a.type === b.type && a.constructor === b.constructor;
  }

  // deep equality of two written argument lists. The identity-returning fold hands back ONE arm, so
  // a merge of containers whose lists disagree must not keep that arm's - `Map<string, number>`
  // folded with `Map<string, string>` is a Map whose value type this layer no longer knows
  function argListsEqual(a, b) {
    if (a === b) return true;
    if (!a || !b || a.length !== b.length) return false;
    // a member is a slot's content exactly as an `.inner` is, holes included, so it compares by the
    // same deep equality - two holes agree, and a hole never agrees with a shape that resolved
    return a.every((arg, index) => innersEqual(arg, b[index]));
  }

  // Separate resolutions of the same primitive tuple can keep their positional proof.
  // Structural and union slots share it only when their evidence is identical.
  function tupleShapesEqual(a, b) {
    return a === b || !!a && !!b && a.min === b.min && a.max === b.max && a.rest === b.rest
      && !!a.slots && a.slots.length === b.slots?.length && a.slots.every((slot, index) => {
      const other = b.slots[index];
      return slot === other || slot?.primitive && other?.primitive && slot.type === other.type
          && slot.literal === other.literal && !slot.literalUnion && !other.literalUnion && slot.mayBeNullish === other.mayBeNullish;
    });
  }

  // deep equality of inner type hints (string hints or type objects)
  function innersEqual(a, b) {
    if (a === b) return true;
    if (!isTypeObject(a) || !isTypeObject(b)) return false;
    // Keeping one nested arm must not keep its structural proof for a different alternative.
    if (a.identity !== b.identity || a.argumentMembers !== b.argumentMembers || !tupleShapesEqual(a.tuple, b.tuple)) return false;
    return typesEqual(a, b)
      && a.literal === b.literal
      && a.literals === b.literals
      && a.literalUnion === b.literalUnion
      && a.readonly === b.readonly
      && a.mixedView === b.mixedView
      && a.promiseLike === b.promiseLike
      && a.mayBeNullish === b.mayBeNullish
      && a.mayBePrimitive === b.mayBePrimitive
      && a.inheritedPresent === b.inheritedPresent
      && a.topObject === b.topObject
      && a.objectKeyword === b.objectKeyword
      && a.functionKeyword === b.functionKeyword
      && a.keyDomainArgs === b.keyDomainArgs
      && a.innerElided === b.innerElided
      && a.innerUnconstrained === b.innerUnconstrained
      && a.innerUnknown === b.innerUnknown
      && innersEqual(a.droppedInner, b.droppedInner)
      && argListsEqual(a.args, b.args)
      && innersEqual(a.inner, b.inner);
  }

  // merge two types into a common type: returns null if outer types differ,
  // strips inner if outer types match but inner types disagree.
  // marker propagation over the (possibly rebuilt / identity-returned) result, so every
  // merge caller gets it for free instead of re-marking by hand: a merged value may be
  // EITHER input at runtime, so mayBeNullish propagates from either side (may-union),
  // while readonly requires BOTH (a readonly | mutable merge is not readonly-certain)
  function commonType(existing, incoming) {
    let merged = commonTypeInner(existing, incoming);
    if (!merged) return merged;
    if (existing && existing.identity !== incoming.identity) merged = merged.withIdentity(null);
    if (existing && existing !== incoming && existing.argumentMembers !== incoming.argumentMembers) {
      merged = merged.withArgumentMembers(null);
    }
    if (existing?.promiseLike || incoming.promiseLike) merged = merged.mark('promiseLike');
    if (existing?.mayBeNullish || incoming.mayBeNullish) merged = merged.mark('mayBeNullish');
    if (existing?.mayBePrimitive || incoming.mayBePrimitive) merged = merged.mark('mayBePrimitive');
    // topObject is a MAY-union like mayBeNullish: assignability to a union target holds
    // when ANY arm accepts, so `object | Object` accepts primitives regardless of arm
    // order (the identity-returned fold otherwise dropped the marker order-dependently)
    if (existing?.topObject || incoming.topObject) merged = merged.mark('topObject');
    if (existing?.functionKeyword || incoming.functionKeyword) merged = merged.mark('functionKeyword');
    // the lowercase `object` keyword is a MAY-union marker for the same reason: every other arm a
    // fold can keep beside it is constructor-null too - the box for a shape this layer did not
    // model, or the boxed top, which is asked first and answers wider still
    if (existing?.objectKeyword || incoming.objectKeyword) merged = merged.mark('objectKeyword');
    // enforced symmetrically: the inner fold may return `existing` by IDENTITY with its
    // readonly marker already set, which made `readonly | mutable` readonly-certain in one
    // arm order but not the other - so the single-readonly merge STRIPS, not just skips-add
    if (existing && (existing.mixedView || incoming.mixedView || existing.readonly !== incoming.readonly
      || existing.promiseLike !== incoming.promiseLike)) merged = merged.mark('mixedView');
    if (existing && existing.readonly && incoming.readonly) merged = merged.mark('readonly');
    else if (existing && merged.readonly) merged = merged.unmark('readonly');
    if (existing && merged.inheritedPresent && !incoming.inheritedPresent) merged = merged.unmark('inheritedPresent');
    if (existing && merged.keyDomainArgs && !incoming.keyDomainArgs) merged = merged.unmark('keyDomainArgs');
    // Preserve positions only when every incoming value has the same tuple shape.
    if (existing && merged.tuple && !tupleShapesEqual(existing.tuple, incoming.tuple)) {
      merged = merged.withTuple(null);
    }
    return merged;
  }

  function commonTypeInner(existing, incoming) {
    if (!existing) return incoming;
    if (!typesEqual(existing, incoming)) return null;
    // two primitives of the same family with distinct literal stamps fold to a literal UNION (`'a' | 'b'`):
    // still a string for member dispatch, but a conditional check against a literal must stay undecidable
    // (some members extend it, others do not). keeping `existing.literal` would mis-fire the branch-picker's
    // both-literal rule (`('a' | 'b') extends 'a'` wrongly TRUE); clearing it to a bare family would mis-fire
    // its wide-vs-literal rule (wrongly FALSE). mark `literalUnion` so the picker folds both branches instead.
    // a single shared literal is kept; a bare-keyword member on either side absorbs the literals into the family
    if (existing.primitive) {
      if (existing.literal === incoming.literal && !existing.literalUnion && !incoming.literalUnion) return existing;
      const merged = new $Primitive(existing.type);
      const existingMembers = literalMembers(existing);
      const incomingMembers = literalMembers(incoming);
      if (!existingMembers && !existing.literalUnion) return merged;
      if (!incomingMembers && !incoming.literalUnion) return merged;
      const union = existingMembers && incomingMembers ? new Set([...existingMembers, ...incomingMembers]) : null;
      const marked = merged.mark('literalUnion');
      return union && union.size <= MAX_LITERAL_UNION_MEMBERS ? marked.withLiterals(union) : marked;
    }
    if (existing.innerUnconstrained === incoming.innerUnconstrained && existing.innerUnknown === incoming.innerUnknown
      && existing.innerElided === incoming.innerElided && innersEqual(existing.droppedInner, incoming.droppedInner)
      && innersEqual(existing.inner, incoming.inner) && argListsEqual(existing.args, incoming.args)) return existing;
    const inner = isTypeObject(existing.inner) && isTypeObject(incoming.inner) ? commonType(existing.inner, incoming.inner) : null;
    const box = new $Object(existing.constructor, inner);
    return inner ? box : box.mark('innerElided');
  }

  function isNullableOrNever(resolved) {
    return resolved.type === 'null' || resolved.type === 'undefined' || resolved.type === 'never';
  }

  function isNullableOrNeverAnnotation(node) {
    return !!node && NULLABLE_NEVER_ANNOTATIONS.has(node.type);
  }

  // cluster-private unified fold: resolve each member, classify via `classify(resolved)`:
  //   FOLD (2) - contribute to commonType
  //   SKIP (1) - skip member, track as fallback for all-skipped case
  //   BAIL (0) - abort, return null
  function foldTypes(members, resolve, classify) {
    let result = null;
    let skipped = null;
    for (const member of members) {
      const resolved = resolve(member);
      const action = classify(resolved);
      if (action === 0) return null; // BAIL
      if (action === 1) { // SKIP
        if (resolved) skipped ??= resolved;
        continue;
      }
      result = commonType(result, resolved);
      if (!result) return null;
    }
    return result ?? skipped;
  }

  // fold union members: unresolvable -> bail, nullable/never -> skip, rest -> fold.
  // a SKIPped null / undefined arm still exists at runtime, so the folded value shape is
  // marked mayBeNullish - receiver narrowing ignores the marker (nullish receivers throw
  // either way), the logical truthy-fold must not (`T | null` is not always-truthy).
  // a dropped `never` arm carries no runtime value and does not mark
  function foldUnionTypes(types, resolve) {
    let droppedNullish = false;
    let nullishType;
    let mixedNullish = false;
    const result = foldTypes(types, resolve, r => {
      if (!r) return 0;
      if (isNullableOrNever(r)) {
        if (r.type !== 'never') {
          droppedNullish = true;
          mixedNullish ||= nullishType !== undefined && nullishType.type !== r.type;
          nullishType ??= r;
        }
        return 1;
      }
      return 2;
    });
    // An all-nullish union still has distinct values: defaults act on undefined alone.
    // A leading never has no runtime value and cannot replace that nullable fallback.
    const folded = result?.type === 'never' && nullishType ? nullishType : result;
    return droppedNullish && folded && (mixedNullish || !isNullableOrNever(folded)) ? folded.mark('mayBeNullish') : folded;
  }

  // a "weak" intersection constituent carries no useful instance-method narrow: null / unresolvable,
  // a bare object (`{}`), or a Function value (a method-typed member such as `(() => T) & C[]`). a
  // concrete container present in the intersection governs member dispatch, so weak members are
  // SKIPped and must not block it from folding in
  function isWeakIntersectionMember(resolved) {
    if (!resolved) return true;
    if (resolved.primitive) return false;
    return !resolved.constructor || resolved.constructor === 'Object' || resolved.constructor === 'Function';
  }

  // fold intersection members: weak constituent -> skip, rest -> fold
  function foldIntersectionTypes(types, resolve) {
    let definitelyPresent = false;
    const result = foldTypes(types, resolve, r => {
      if (isWeakIntersectionMember(r)) return 1;
      // An intersection must satisfy every arm, including a required, non-nullish slot.
      if (!r.mayBeNullish && !isNullableOrNever(r)) definitelyPresent = true;
      return 2;
    });
    return definitelyPresent && result?.mayBeNullish ? result.unmark('mayBeNullish') : result;
  }

  // compute common inner type from tuple elements using a parameterized resolver
  // returns the common type if all non-nullable elements agree, null otherwise
  function resolveTupleInner(elements, resolver) {
    const result = foldTypes(elements, elem => {
      // rest element: ...string[] or ...Array<string> - resolve the collection type, use its inner
      if (isTupleRestElement(elem)) return resolveInnerType(resolver(unwrapTupleMember(elem)));
      return resolver(unwrapTupleMember(elem));
    }, r => !r ? 0 : isNullableOrNever(r) ? 1 : 2);
    // all-nullable tuples: return null (unknown inner), not the nullable fallback
    return result && isNullableOrNever(result) ? null : result;
  }

  // resolve a type annotation, returning null for nullable/never types (not useful as inner types).
  // `mayBeNullish` records "a null / undefined arm was dropped from this union" - which is exactly
  // what `NonNullable<T>` removes, so the marker must not outlive the strip. leaving it on made
  // MORE type information produce a WIDER answer: `NonNullable<I['a']>` stayed generic where the
  // bare `I['a']` it is derived from would have narrowed
  function resolveNonNullableAnnotation({ node, scope, depth, typeParamMap, seen }) {
    if (!node) return null;
    const resolved = safeInnerType(resolveAnnotationInContext({ node, scope, depth, typeParamMap, seen }));
    return resolved?.mayBeNullish ? resolved.unmark('mayBeNullish') : resolved;
  }

  // collapse a resolved inner-Type to null when it is nullable / never / falsy - or not a
  // Type at all: a cyclic type-param default (`Self<T = T[]>`) leaks the raw default
  // ANNOTATION through the subst map as a "resolved" value (the G-WRONGMAYBE-DEFAULT-LEAK
  // class), and an AST node in the inner slot poisons every downstream reader (innersEqual /
  // toHint / markers). used at `new $Object(ctor, inner)` build sites where carrying a
  // nullable inner would mis-narrow downstream member dispatch (a `Promise<null>` shape
  // leaks the `null` into element-narrow queries that expect a useful inner). single source
  // of truth so the build sites (HKT apply, array-as-type, generator return-type) can't drift
  function safeInnerType(inner) {
    return isTypeObject(inner) && !isNullableOrNever(inner) ? inner : null;
  }

  // fold the per-arm answers of a union whose arms are ALTERNATIVES OF ONE VALUE - a callee that
  // is one of several signatures, and so on. nullish arms drop out; an arm nothing can resolve
  // sinks the whole answer; the survivors must converge, because the value could be any of them
  // and a narrow that holds for only one arm dispatches the rest through a wrong-family Maybe.
  // a non-union node is simply its own single arm
  function foldUnionArmTypes(node, resolveArm) {
    if (!isUnionType(node)) return resolveArm(node);
    // nullish arms drop on the ANNOTATION, not after resolution as the sibling value-union fold
    // does, and nothing here marks the result nullish: these arms are alternative CALLEES, so a
    // nullish one contributes no return at all - it throws - rather than a nullish return
    const arms = node.types
      .map(arm => peelTSParenthesized(unwrapTypeAnnotation(arm)))
      .filter(arm => !isNullableOrNeverAnnotation(arm));
    return foldTypes(arms, resolveArm, resolved => resolved ? 2 : 0);
  }

  return {
    tupleElements,
    rebuildTupleElements,
    tupleAsArrayType,
    elementContainerType,
    resolveParametersParams,
    resolveThisParamAnnotation,
    findTupleElement,
    resolveAnnotationInContext,
    typesEqual,
    commonType,
    isNullableOrNever,
    isNullableOrNeverAnnotation,
    foldUnionTypes,
    foldUnionArmTypes,
    foldIntersectionTypes,
    resolveTupleInner,
    resolveNonNullableAnnotation,
    safeInnerType,
  };
}
