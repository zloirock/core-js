// Known-builtin type lookup. resolves built-in static / instance / global hints from the
// shared `KNOWN_*` registries (`@core-js/compat/known-built-in-return-types` JSON) into
// `$Object` / `$Primitive` Type-object representations. shared by every site that needs to
// recognise `Math.max() -> number`, `arr.map() -> Array`, `globalThis.NaN -> number`, etc.
// without re-walking AST shape.
//
// Public surface:
//   typeFromHint(hint, objectType?, callPath?) - hint -> Type object (recursive for nested
//                                               element / resolved slots; objectType supplies
//                                               the 'inherit' inner, callPath the call-side
//                                               directives - omit it and they answer nothing)
//   resolveInnerType(type)                    - container element peel (string hint or
//                                               cached Type object slot)
//   unwrapPromise(type)                       - recursive Promise<Promise<...T>> -> T
//   promiseRefInner(node, scope)              - single-step Promise / PromiseLike /
//                                               Thenable type-ref -> first typeArg
//                                               annotation; null otherwise
//   isPromiseRefName(name)                    - name predicate for the synonym set
//   lookupNested(table, key1, key2)           - two-level registry table accessor
//   resolveGlobalMember(path)                 - MemberExpression -> { objectName, memberName }
//                                               when receiver is a known global
//   resolveKnownInstanceMember(path, table, callPath?)
//                                             - registry-keyed instance member resolver
//   resolveKnownStaticReturnType(callee, callPath)
//   resolveKnownPropertyReturnType(path)
//   resolveGlobalStaticReference(path)
//   resolveKnownGlobalReference(path)
import {
  PRIMITIVES,
  PRIMITIVE_WRAPPERS,
  PROMISE_SYNONYMS,
  RESOLUTION_DIRECTIVES,
  $Object,
  $Primitive,
  callArgumentPaths,
} from './base.js';
import { isTypeReferenceNode, typeRefName } from './ast-shapes.js';
import {
  callArgumentPathAt,
  effectiveArgsLength,
  FUNCTION_LIKE_NODE_TYPES,
  getTypeArgs,
  isCallShape,
  pathOfNode,
  peelTransparentWrapperPath,
  resolveCallArgument,
  resolveCallArgumentCoords,
  SKIPPABLE_WRAPPER_TYPES,
  unwrapRuntimeExpr,
  TRANSPARENT_EXPR_WRAPPER_TYPES,
} from '../helpers/ast-patterns.js';

const { hasOwn } = Object;

// invocation shapes whose value IS whatever the callee returns, so the return-shape rules below
// (`resolved` flattening, the `argument` directives) carry through them. `new` is excluded
// deliberately - it yields the constructed object no matter what the callee returns
const RETURNING_INVOCATION_TYPES = new Set([
  'CallExpression',
  'OptionalCallExpression',
  'TaggedTemplateExpression',
]);

const MAX_PEEL = 16;
const STRING_PROTOCOLS = {
  match: 'match',
  matchAll: 'matchAll',
  replace: 'replace',
  replaceAll: 'replace',
  search: 'search',
  split: 'split',
};

export function createKnownGlobals({
  babelNodeType,
  isMemberLike,
  isGlobalTypeName,
  withTypeReferenceScope,
  settleValue,
  instanceSlotWritten,
  arrayElementsMayBeRetyped,
  memberHopWritten,
  isMutatedStatic = () => false,
  isNullableOrNever,
  resolveMemberPropertyName,
  resolveGlobalName,
  resolveNodeType,
  KNOWN_STATIC_METHOD_RETURN_TYPES,
  KNOWN_STATIC_PROPERTY_RETURN_TYPES,
  KNOWN_INSTANCE_PROPERTY_RETURN_TYPES,
  KNOWN_GLOBAL_PROPERTY_RETURN_TYPES,
  KNOWN_GLOBAL_METHOD_RETURN_TYPES,
  // the vocabulary is the resolver's own, so it defaults to the declaration next door. it stays a
  // parameter only so a suite can hand in a doctored one: a directive the data ships with no
  // branch here is a mismatch nothing else can build
  KNOWN_RESOLUTION_DIRECTIVES = RESOLUTION_DIRECTIVES,
  commonType,
  elementContainerType,
  resolveSettledReturnType,
  resolveKnownStaticEntry,
  resolveRuntimeExpression,
}) {
  // Registry membership needs no receiver type. Resolving an impossible property first
  // recursively re-resolves every prefix of a deep member chain, even for a plain proxy.
  const instancePropertyNames = new Set(Object.values(KNOWN_INSTANCE_PROPERTY_RETURN_TYPES).flatMap(Object.keys));

  // Bare and wrapped directives use the same vocabulary. An unreadable directive yields
  // no type, while a directive missing its implementation must fail loudly.
  function typeFromHint(hint, objectType, callPath) {
    const name = typeof hint === 'string' ? hint : hint.type;
    // Neither a union nor an effects-only hint names a single result type.
    // An explicit null still describes an object with an unknown constructor.
    if (name === undefined) return null;
    // A callable gives String.dedent a new tag. Even a function can have a null prototype
    // and look like Object, so check the literal behind a binding or an identity call.
    if (hint === KNOWN_STATIC_METHOD_RETURN_TYPES.String?.dedent) {
      const first = directiveArgument(callPath);
      const ctor = typeOfArgument(first)?.constructor;
      if (ctor === 'Function') return new $Object(ctor);
      if (ctor !== 'Object') return ctor ? new $Primitive(name) : null;
      const value = resolveRuntimeExpression(first);
      if (value.node.type === 'ObjectExpression') return new $Primitive(name);
      const callee = isCallShape(value.node) && value.get('callee');
      const input = callee && resolveKnownStaticEntry(callee.node, callee)?.type === 'argument' && directiveArgument(value);
      if (!input || resolveRuntimeExpression(input).node.type !== 'ObjectExpression') return null;
    }
    let base;
    const side = KNOWN_RESOLUTION_DIRECTIVES[name];
    if (side === 'receiver') {
      if (name !== 'inherit') throw new Error(`no resolver for receiver directive '${ name }'`);
      base = resolveInnerType(objectType);
    } else if (side === 'call') {
      base = resolveArgumentDirective(name, callPath, objectType);
    } else if (PRIMITIVES.has(name)) {
      base = new $Primitive(name);
    } else {
      if (typeof hint === 'string') return new $Object(name);
      // A resolved slot unwraps promises. For an identity argument the value itself
      // can also have a then method, even when its nominal type is an ordinary object.
      const innerHint = hint.element ?? hint.resolved ?? null;
      let inner = innerHint ? typeFromHint(innerHint, objectType, callPath) : null;
      if (hint.resolved !== undefined && inner) {
        inner = innerHint === 'argument' ? settleValue(directiveArgument(callPath), inner) : unwrapPromise(inner);
      }
      // Keep the container when the element is unknown. Its elision marker distinguishes
      // the missing evidence from a bare constructor whose element is unconstrained.
      base = elementContainerType(new $Object(name), null, inner);
    }
    return hint.nullable && base ? base.mark('mayBeNullish') : base;
  }

  // resolve the inner (element/resolved) type of a container
  // $Primitive stores inner as a hint string (lazy), $Object stores it as a type object (eager)
  function resolveInnerType(type) {
    if (!type?.inner) return null;
    const { inner } = type;
    return typeof inner === 'string' ? new $Primitive(inner) : inner;
  }

  // recursively unwrap Promise layers: Promise<Promise<T>> -> T
  // Promise without inner (Promise<any>) unwraps to null (unknown) since await resolves to any
  function unwrapPromise(type) {
    let result = type;
    while (result?.type === 'object' && result.constructor === 'Promise') {
      const inner = resolveInnerType(result);
      if (!inner) return null;
      result = inner;
    }
    return result;
  }

  // single-source predicate for "type-ref name unwraps as a Promise per Awaited<> semantics".
  // shared between every site that needs to recognise Promise / PromiseLike / Thenable -
  // extending the synonym set propagates through one place
  function isPromiseRefName(name) {
    return name === 'Promise' || PROMISE_SYNONYMS.has(name);
  }

  // single-step probe: if `node` is a Promise / PromiseLike / Thenable type-reference,
  // return its first type argument unless a local binding shadows that name.
  function promiseRefInner(node, scope) {
    if (!isTypeReferenceNode(node)) return null;
    const name = typeRefName(node);
    if (!isPromiseRefName(name) || !withTypeReferenceScope(node, scope, at => isGlobalTypeName(name, at))) return null;
    return getTypeArgs(node)?.params?.[0] ?? null;
  }

  // two-level table lookup: table[key1][key2]
  function lookupNested(table, key1, key2) {
    const group = hasOwn(table, key1) ? table[key1] : null;
    return group && hasOwn(group, key2) ? group[key2] : null;
  }

  // the receiver may sit behind transparent wrappers or a sequence tail
  // (`(eff(), Array).from(x)`): peel those structural forms before the global lookup. this is a
  // bounded (MAX_PEEL) structural peel - transparent wrappers / sequence-tail / simple `=`
  // assignment only; it does NOT follow identifier bindings the way `resolveRuntimeExpression` does
  function peelToRuntimeObject(objectPath) {
    let cur = objectPath;
    for (let i = 0; i < MAX_PEEL && cur?.node; i++) {
      const { type } = cur.node;
      if (type === 'SequenceExpression' && cur.node.expressions.length) {
        cur = cur.get('expressions')[cur.node.expressions.length - 1];
      } else if (type === 'AssignmentExpression' && cur.node.operator === '=') {
        // `(a = Array).from()` evaluates to the assigned value (rightmost operand) at runtime -
        // peel to the right operand so the return type narrows off the real constructor
        cur = cur.get('right');
      } else if (SKIPPABLE_WRAPPER_TYPES.has(type)) {
        cur = cur.get('expression');
      } else break;
    }
    return cur;
  }

  // resolve the global object name and property name from a MemberExpression
  function resolveGlobalMember(path) {
    const memberName = resolveMemberPropertyName(path);
    if (!memberName) return null;
    const objectName = resolveGlobalName(peelToRuntimeObject(path.get('object')));
    return objectName ? { objectName, memberName } : null;
  }

  // resolve return type of a known instance member (method or property) from a lookup table
  // for methods, objectType is passed through to typeFromHint to resolve 'inherit'
  function resolveKnownInstanceMember(
    path,
    table,
    callPath,
    object = path.get('object'),
    name = resolveMemberPropertyName(path),
    pairing = null,
  ) {
    if (!name || !object) return null;
    const objectType = resolveNodeType(object);
    if (!objectType) return null;
    const key = objectType.primitive ? (PRIMITIVE_WRAPPERS[objectType.type] || null) : objectType.constructor;
    if (!key) return null;
    const hint = lookupNested(table, key, name);
    // An emitted dispatcher borrows its return type from the original method.
    // A stored array may have received different elements before that invocation.
    if (callPath && key === 'Array' && (hint === 'inherit' || hint?.type === 'inherit')
      && memberHopWritten(object, typeof callPath.node.start === 'number' ? callPath : object, [null])) return null;
    if (pairing && key === 'Array' && (hint === 'inherit' || hint?.type === 'inherit')
      && arrayElementsMayBeRetyped(object, callPath, { followed: pairing.thisArg })) return null;
    if (!hint || instanceSlotWritten?.(object, name) || isMutatedStatic(`${ key }.prototype`, name, { node: path.node, path })) return null;
    if (key === 'String' && hasOwn(STRING_PROTOCOLS, name)
      && (pairing ? pairing.argsUnknown || pairing.args.length : callPath?.node.arguments?.length)) {
      const argument = pairing ? !pairing.argsUnknown && pathOfNode(callPath, resolveCallArgument(pairing.args, 0))
        : directiveArgument(callPath);
      if (!argument) return null;
      const symbol = STRING_PROTOCOLS[name];
      const value = unwrapRuntimeExpr(argument.node);
      const regexp = value.type === 'RegExpLiteral' || !!value.regex;
      if (regexp ? isMutatedStatic('RegExp.prototype', `Symbol.${ symbol }`)
        : !resolveNodeType(argument)?.primitive) return null;
    }
    return typeFromHint(hint, objectType, pairing ? null : callPath);
  }

  // `new Promise.resolve(x)` constructs rather than returns the callee's value, so no directive
  // describes it. checked via node.type so the gate works for both babel paths (which expose
  // `.isCallExpression()`) and estree-toolkit paths (which do not)
  function directiveArgument(callPath, index = 0) {
    if (!RETURNING_INVOCATION_TYPES.has(callPath?.node?.type)) return null;
    const args = callArgumentPaths(callPath);
    // which raw slot holds the EFFECTIVE argument at `index` is the canon's question, and it answers
    // it better than a spread-anywhere bail did: `f(...[a, b])` still names its arguments, and only
    // a spread whose source is not a literal makes the position undecidable
    const coords = resolveCallArgumentCoords(args.map(a => a.node), index, isMutatedStatic);
    return coords ? callArgumentPathAt(args, coords) : null;
  }

  // the value a slot holds, as written. AWAITING is not this function's business: it belongs to the
  // `resolved` slot, which is what "settles to" means - `Promise.resolve(p)` unwraps p while
  // `Object.freeze(p)` hands the very same promise back, and both read argument 0 through here
  function typeOfArgument(path) {
    const type = path && resolveNodeType(path);
    return !type || isNullableOrNever(type) ? null : type;
  }

  // the function a callback slot NAMES: written inline, or referenced by a name the runtime-
  // expression canon resolves. null when the slot holds no function at all
  function callbackPathOf(path) {
    const type = path?.node && babelNodeType(path.node);
    if (!type) return null;
    if (FUNCTION_LIKE_NODE_TYPES.has(type)) return path;
    // only a REFERENCE has anything for the runtime canon to follow - a literal, an object or an
    // array denotes itself. this guard is not an optimisation detail: the walk runs on every later
    // argument of every directive call, and data arguments (`Promise.try(fn, 1, 2, 3)`) are the
    // common case. the wrapper set is the TRANSPARENT one, not the TS-only one: babel strips
    // `(mk)` at parse and oxc keeps a `ParenthesizedExpression`, so the narrower set answered
    // differently per parser on the same source
    if (type !== 'Identifier' && !TRANSPARENT_EXPR_WRAPPER_TYPES.has(type)) return null;
    const resolved = resolveRuntimeExpression(path);
    return resolved?.node && FUNCTION_LIKE_NODE_TYPES.has(babelNodeType(resolved.node)) ? resolved : null;
  }

  // the branches below ARE the list of call directives this file implements - a `default` that
  // throws is what keeps them honest against the shipped vocabulary, and it is reached even when
  // the argument is unreadable, so a name with no branch can never answer off the last one
  function resolveArgumentDirective(directive, callPath, objectType) {
    const first = directiveArgument(callPath);
    if (directive === 'argument') return first && typeOfArgument(first);
    if (directive === 'argument-element') return awaitedLiteralElement(first);
    if (directive !== 'argument-return' && directive !== 'mapped-element'
      && directive !== 'then-return' && directive !== 'reduce-accumulator') {
      throw new Error(`no resolver for call directive '${ directive }'`);
    }
    if (!first) return null;
    if (directive === 'argument-return') return callbackResult(first);
    const second = directiveArgument(callPath, 1);
    const length = second ? null : effectiveArgsLength(callArgumentPaths(callPath).map(arg => arg.node), isMutatedStatic);
    const absent = length !== null && length < 2;
    const secondType = second && resolveNodeType(second);
    if (directive === 'mapped-element') {
      if (!absent && secondType?.type !== 'undefined') return callbackResult(second);
      return isMutatedStatic('Array.prototype', 'Symbol.asyncIterator') ? null : awaitedLiteralElement(first);
    }
    if (directive === 'then-return') {
      // Unknown and spread rejection handlers can recover with a different family.
      const ctor = secondType?.constructor;
      const nonCallable = secondType?.primitive || ctor && ctor !== 'Function' && ctor !== 'Object';
      return absent || nonCallable ? callbackResult(first) : null;
    }
    // An empty iterator keeps its initial value. Without an initializer, a
    // singleton keeps its first element without invoking the reducer.
    const initial = absent ? resolveInnerType(objectType) : second && settleValue(second, secondType);
    const result = callbackResult(first);
    return initial && result ? commonType(initial, result) : null;
  }

  function callbackResult(path) {
    const fn = callbackPathOf(path);
    if (!fn) return null;
    const result = resolveSettledReturnType(fn);
    return result && !isNullableOrNever(result) ? result : null;
  }

  function awaitedLiteralElement(first) {
    if (!first || isMutatedStatic('Array.prototype', 'Symbol.iterator')) return null;
    const literal = peelTransparentWrapperPath(first);
    if (babelNodeType(literal.node) !== 'ArrayExpression') return null;
    let inner = null;
    for (const element of literal.get('elements')) {
      if (!element?.node || babelNodeType(element.node) === 'SpreadElement') return null;
      const awaited = settleValue(element, typeOfArgument(element));
      if (!awaited) return null;
      inner = inner ? commonType(inner, awaited) : awaited;
      if (!inner) return null;
    }
    return inner;
  }

  function resolveKnownStaticReturnType(callee, callPath) {
    if (!isMemberLike(callee)) return null;
    const info = resolveGlobalMember(callee);
    if (!info) return null;
    // a monkey-patched static returns whatever the patch returns - drop the known narrow to generic
    if (isMutatedStatic(info.objectName, info.memberName, { node: callee.node, path: callee })) return null;
    const hint = lookupNested(KNOWN_STATIC_METHOD_RETURN_TYPES, info.objectName, info.memberName);
    if (!hint) return null;
    return typeFromHint(hint, undefined, callPath);
  }

  function resolveKnownPropertyReturnType(path) {
    return instancePropertyNames.has(resolveMemberPropertyName(path))
      ? resolveKnownInstanceMember(path, KNOWN_INSTANCE_PROPERTY_RETURN_TYPES) : null;
  }

  // resolve type of a known global static member (e.g. Math.PI, Number.MAX_SAFE_INTEGER, Math.max)
  // static properties return their known type, static methods return Function
  function resolveGlobalStaticReference(path) {
    const info = resolveGlobalMember(path);
    if (!info) return null;
    return knownStaticMemberType(info.objectName, info.memberName, path);
  }

  // A destructured method and a reference to its injected import carry the same type.
  function knownStaticMemberType(objectName, memberName, path) {
    // a monkey-patched static holds whatever the patch assigned - drop the known narrow to generic,
    // mirroring resolveKnownStaticReturnType's gate
    if (isMutatedStatic(objectName, memberName, { node: path.node, path })) return null;
    const propHint = lookupNested(KNOWN_STATIC_PROPERTY_RETURN_TYPES, objectName, memberName);
    if (propHint) return typeFromHint(propHint);
    return lookupNested(KNOWN_STATIC_METHOD_RETURN_TYPES, objectName, memberName) ? new $Object('Function') : null;
  }

  // resolve type of a global property or method accessed through a global proxy
  // e.g. globalThis.NaN -> number, window.parseInt -> Function
  function resolveKnownGlobalReference(path) {
    const name = resolveGlobalName(path);
    if (!name) return null;
    if (hasOwn(KNOWN_GLOBAL_PROPERTY_RETURN_TYPES, name)) return typeFromHint(KNOWN_GLOBAL_PROPERTY_RETURN_TYPES[name]);
    if (hasOwn(KNOWN_GLOBAL_METHOD_RETURN_TYPES, name)) return new $Object('Function');
    return null;
  }

  // `resolveGlobalMember` also names the static a callee calls (`resolveStaticCalleePair`)
  return {
    peelToRuntimeObject,
    resolveGlobalMember,
    typeFromHint,
    resolveInnerType,
    unwrapPromise,
    promiseRefInner,
    isPromiseRefName,
    lookupNested,
    resolveKnownInstanceMember,
    resolveKnownStaticReturnType,
    resolveKnownPropertyReturnType,
    knownStaticMemberType,
    resolveGlobalStaticReference,
    resolveKnownGlobalReference,
  };
}
