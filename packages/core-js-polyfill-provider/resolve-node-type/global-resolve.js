// Global-reference resolution. classifies AST shapes that bind to known runtime globals or
// their prototype/instance forms:
//   - bare Identifier with no scope binding -> `<name>` (e.g. `Map`, `parseInt`)
//   - `globalThis.X` / `window.X` / `self.X` / `global.X` / top-level `this.X` -> `<X>`
//   - `Cls.prototype` / `const { prototype: P } = Cls; P.method()` -> instance of Cls
//   - `class C extends Base<T>` / `class C extends Cls` -> resolveKnownContainerType base
//     (preserves type-arg through to instance method dispatch)
//
// Public surface:
//   isGlobalProxy(objectPath)
//   resolveGlobalName(path)                  - extracts the canonical global name from any
//                                              of the shapes above; null otherwise
//   knownConstructorAt(path)                 - resolve through runtime-binding chain then
//                                              probe via resolvePrototypeInstance
//   resolvePrototypeAsInstance(path)         - MemberExpression `Cls.prototype` + destructure
//                                              `const { prototype: P } = Cls` paths
//   resolveClassInheritance(classPath)       - walk `extends` chain to the first known base
//                                              constructor, with type-arg propagation
import { MAX_DEPTH, boxForDeclaration } from './base.js';
import {
  globalProxyMemberName,
  guaranteedRealmObjectName,
  inlineCallProxyGlobalRoot,
  isProxyGlobalIdentifierNode,
} from '../detect-usage/resolve.js';
import {
  definedBranchOfGuardConditional,
  isMutatedGlobalSlot,
  isTopLevelThisContext,
  classSuperPath,
  getHeritageTypeArgs,
  isAmbientBinding,
  patternLiteralKeyPath,
  peelArrayWrapBindingLayers,
  peelSkippableWrapperPath,
  POSSIBLE_GLOBAL_OBJECTS,
  aliasDeclScope,
  staticMemberKeyName,
} from '../helpers/ast-patterns.js';
import { walkStaticReceiverChain } from '../detect-usage/destructure.js';

export function createGlobalResolve({
  t,
  getScopeBinding,
  isMemberLike,
  keyMatchesName,
  resolveMemberPropertyName,
  resolveKnownConstructor,
  resolvePrototypeInstance,
  resolveGlobalSurfaceKeyPath,
  resolveRuntimeExpression,
  resolveSuperClassPath,
  resolveKnownContainerType,
  resolveTypeAnnotation,
  resolveComputedKeyName,
  getKeyName,
  babelBindingAdapter,
  decidedOperandPath,
}) {
  // a destructure key-path context for `patternLiteralKeyPath`: a computed key that is a
  // const-bound string (`const k = 'Array'; { [k]: A } = globalThis`) folds through the canonical
  // scope-aware resolver, a plain key reads its literal name - without this the const key resolves
  // to nothing and the whole destructured-global alias degrades to a generic dispatch
  function destructureKeyCtx(scope, path) {
    return {
      scope,
      adapter: babelBindingAdapter,
      path,
      resolveKey: ({ node, computed, scope: keyScope }) => computed ? resolveComputedKeyName(node, keyScope) : getKeyName(node),
    };
  }
  // TS-runtime shadow filter: raw `scope.getBinding(name)` returns a binding for `declare
  // const X` / `import type { X }` / TSEnumDeclaration / TSInterfaceDeclaration / etc.,
  // but at RUNTIME those declarations are elided by tsc and `name` falls through to the
  // global. without the filter, `declare const Map: any; new Map()` reads as
  // "Map shadowed locally -> not global" and the polyfill emit suppression breaks
  // `path` is the use site: routed through the hook so an over-hoisted `namespace N {}` /
  // `declare global {}` binding does not read as a local shadow of the global for a use OUTSIDE
  // the block (estree side). babel's default hook is the raw lookup, so this stays a no-op there
  function hasRuntimeBinding(scope, name, path = null) {
    const binding = getScopeBinding({ scope, name, path });
    if (!binding) return false;
    return !isAmbientBinding(binding);
  }

  // proxy-global chain link: `globalThis.self`, `globalThis.window`, etc. - each link's
  // property name is in `POSSIBLE_GLOBAL_OBJECTS` AND the chain root is a proxy global.
  // mirror `globalProxyMemberName`'s walk but stays in resolve-node-type's path-based API
  function isProxyGlobalChainLink(objectPath) {
    if (!t.isMemberExpression(objectPath.node) && !t.isOptionalMemberExpression(objectPath.node)) return false;
    // the structural fold first and, for a computed key it cannot read (a TS enum member spells
    // one), this layer's own scope-aware key resolver - named only structurally, an enum-spelled
    // hop left the read below it un-narrowed while every other spelling of that key narrowed
    const propName = staticMemberKeyName(objectPath.node)
      ?? (objectPath.node.computed ? resolveComputedKeyName(objectPath.node.property, objectPath.scope) : null);
    // a user-replaced hop slot (`globalThis.self = fake`) is the user's redirection - walking
    // through it would narrow to the pristine constructor's type on a foreign runtime value
    // (the detect-usage walk already honors the slot; this is its type-channel mirror)
    return !!propName && POSSIBLE_GLOBAL_OBJECTS.has(propName)
      && !isMutatedGlobalSlot(babelBindingAdapter, propName, { node: objectPath.node, path: objectPath })
      && isGlobalProxy(objectPath.get('object'));
  }

  function isGlobalProxy(objectPath) {
    // peel to the VALUE the path denotes, alternating the forwarding shapes:
    //  - transparent wrappers - oxc preserves ParenthesizedExpression around shapes like
    //    `(((() => globalThis) as any)()).Map` where the inner shape IS a proxy-global call;
    //    babel strips parens at AST build so this step is a no-op for it
    //  - a SequenceExpression `(eff(), globalThis.self)` evaluates to its tail, so the proxy-global
    //    root IS the tail (mirrors the IIFE-callee SE peel below and the runtime value path) - else
    //    `(c++, globalThis.self).Array.prototype` under-narrows its receiver type (generic instance
    //    helper / over-injected es.string.* in the destructure)
    //  - the RENDERED probe guard (`null == g.window ? void 0 : _self`) holds the collapsed surface
    //    in its DEFINED branch. an emitter that re-visits its own output asks this question a second
    //    time, and reading the ternary as an opaque value lost the receiver's type between the two
    //    passes - a generic instance helper over a provably Array receiver, on one leg only
    for (;;) {
      objectPath = peelSkippableWrapperPath(objectPath);
      if (!objectPath?.node) return false;
      if (objectPath.node.type === 'SequenceExpression') {
        const exprs = objectPath.get('expressions');
        if (!exprs.length) return false;
        objectPath = exprs.at(-1);
        continue;
      }
      //  - a `??` / `||` over a guaranteed realm name ITSELF always yields that left operand: the
      //    binding is guaranteed (by the language for `globalThis`, by the ponyfill entry for
      //    `self`), and an object is neither nullish nor falsy - the right side is dead code the
      //    reader wrote defensively (`(globalThis ?? {}).Number.MAX_SAFE_INTEGER` is a number).
      //    the name matters: `window` / `global` are the environment PROBES this codebase guards
      //    everywhere, and a nav that can short-circuit (`f()?.window?.self ?? { Array }`)
      //    makes the right side live - reading through it there collapses a real union.
      //    a CONDITIONAL keeps its refusal for the same reason: two arms, no dead one
      const logicalLeft = objectPath.node.type === 'LogicalExpression'
        && (objectPath.node.operator === '??' || objectPath.node.operator === '||')
        ? peelSkippableWrapperPath(objectPath.get('left')) : null;
      if (logicalLeft?.node && t.isIdentifier(logicalLeft.node) && guaranteedRealmObjectName(logicalLeft.node.name)
        && !hasRuntimeBinding(logicalLeft.scope, logicalLeft.node.name, logicalLeft)) {
        objectPath = logicalLeft;
        continue;
      }
      // a NESTED default (`((self ?? {}) ?? {})`) buries the guaranteed name one logical deeper -
      // step into the left arm and let the loop re-ask; a non-proving inner arm bottoms out below
      // exactly like the outer one would
      if (logicalLeft?.node?.type === 'LogicalExpression'
        && (logicalLeft.node.operator === '??' || logicalLeft.node.operator === '||')) {
        objectPath = logicalLeft;
        continue;
      }
      //  - a chain-ASSIGN hands the stored value on for the same reason a sequence hands its tail on
      //    (`(v = globalThis.self).Number.MAX_SAFE_INTEGER` reads the realm's `Number`) - reading the
      //    store as opaque lost the static's own type and injected an instance helper over a number
      if (objectPath.node.type === 'AssignmentExpression' && objectPath.node.operator === '=') {
        objectPath = objectPath.get('right');
        continue;
      }
      const defined = definedBranchOfGuardConditional(objectPath.node, {
        scope: objectPath.scope,
        adapter: babelBindingAdapter,
        path: objectPath,
      });
      if (!defined) break;
      objectPath = objectPath.get(defined === objectPath.node.alternate ? 'alternate' : 'consequent');
    }
    if (t.isIdentifier(objectPath.node)) {
      // delegate to the node-based resolver so the path- and node-level proxy-global checks agree on a
      // const-alias / destructure binding (`const g = globalThis; g.Array...`) AND on a post-rewrite
      // generated alias (babel mutates `globalThis` to `_globalThis` in place, so the alias init is the
      // import - recognized via the polyfillHint side-channel). it covers the bare literal-proxy-global
      // case identically and is cycle-guarded against const-alias loops
      return isProxyGlobalIdentifierNode({
        node: objectPath.node,
        scope: objectPath.scope,
        adapter: babelBindingAdapter,
        path: objectPath,
      });
    }
    // top-level `this` (not inside any non-arrow function or class) is a global proxy
    if (t.isThisExpression(objectPath.node) && isTopLevelThisContext(objectPath)) return true;
    if (isProxyGlobalChainLink(objectPath)) return true;
    if (t.isCallExpression(objectPath.node) || t.isOptionalCallExpression(objectPath.node)) {
      // a provable call root - a literal IIFE, a NAMED single-return wrapper chain (`const f =
      // () => g(); const g = () => globalThis; f().Array...`) or an identity-param pass-through
      // - proves through the canonical inline walk, the same canon the detect channels collapse
      // this root with. a weaker bespoke IIFE walk here split the channels: the value channel
      // collapsed the chain while the type walk bailed, leaving a generic instance helper and
      // over-injected es.string.* imports on a provably Array receiver
      const buried = inlineCallProxyGlobalRoot({
        callNode: objectPath.node,
        scope: objectPath.scope,
        adapter: babelBindingAdapter,
        path: objectPath,
      });
      return !!buried && isProxyGlobalIdentifierNode({
        node: buried,
        scope: objectPath.scope,
        adapter: babelBindingAdapter,
        path: objectPath,
      });
    }
    return false;
  }

  // user-aliased global `const A = Array; new A()`: walk const aliases through
  // `resolveRuntimeExpression`. accept only when the walk LANDED on a different unbound
  // Identifier that's a KNOWN constructor - otherwise bail so generic dispatchers kick in
  function resolveAliasedGlobalName(path) {
    const walked = resolveRuntimeExpression(path);
    const node = walked?.node;
    if (!node || node === path.node || !t.isIdentifier(node)) return null;
    if (hasRuntimeBinding(walked.scope, node.name, walked)) return null;
    return resolveKnownConstructor(node.name) ? node.name : null;
  }

  // `const { window: { Array } } = globalThis` - destructure-leaf bound to a global. walks
  // the ObjectPattern + init through `walkStaticReceiverChain` so the leaf identifier
  // resolves to the source proxy-global's named entry. without this, downstream
  // `Array.from(...)` loses its return-type narrow because `Array` shows a local binding and
  // `resolveAliasedGlobalName` bails at `followableVarInit` on ObjectPattern ids. the array-wrap
  // positional peel is shared with the class-walk symbol-alias chain-follow
  function resolveDestructuredGlobalName(path) {
    const binding = getScopeBinding({ scope: path.scope, name: path.node.name, path });
    const declarator = binding?.path?.node;
    if (!declarator || binding.constantViolations?.length || !t.isVariableDeclarator(declarator)) return null;
    if (!declarator.init) return null;
    const declScope = aliasDeclScope(binding, path.scope);
    const keyCtx = destructureKeyCtx(declScope, binding.path);
    // peel array-wrap layers (`const [{ Array: A }] = [globalThis]`) positionally to the inner
    // ObjectPattern + init element (mirrors the usage-side resolveArrayWrappedProxyGlobalAlias)
    // so the leaf still resolves; spread-shifted pairing bails inside the shared peel. `keyCtx`
    // lets the slot-detection fold a computed const key (`[{ [k]: A }]`) as the outer read does
    const peeled = peelArrayWrapBindingLayers(declarator.id, declarator.init, path.node.name, keyCtx);
    if (!peeled) return null;
    const { id, init } = peeled;
    if (id?.type !== 'ObjectPattern') return null;
    const keyPath = patternLiteralKeyPath(id, path.node.name, keyCtx);
    if (!keyPath?.length) return null;
    return walkStaticReceiverChain({
      receiverNode: init,
      walkPath: keyPath,
      scope: aliasDeclScope(binding, path.scope),
      adapter: babelBindingAdapter,
      path: binding.path,
    });
  }

  // peel transparent wrappers off a path so a parenthesized / TS-cast / optional-chain-wrapped
  // global or proxy-global callee resolves identically on both parsers (oxc preserves
  // ParenthesizedExpression + ChainExpression that babel drops at parse): `(Array)`,
  // `(globalThis).Map`, `(globalThis.Array).from`, `new (globalThis?.Array)()`. canonical
  // peelSkippableWrapperPath covers paren + ChainExpression + TS (a paren-only peel left an oxc
  // `(globalThis?.Array)` as a ChainExpression -> not member-like -> under-narrowed).
  // a selection this build decides names what the operand it yields names (`decidedOperandPath`):
  // `new (typeof Symbol != 'undefined' ? Array : String)()`
  function resolveGlobalName(path) {
    path = peelSkippableWrapperPath(path);
    for (let operand = decidedOperandPath(path); operand; operand = decidedOperandPath(path)) path = peelSkippableWrapperPath(operand);
    if (t.isIdentifier(path.node)) {
      if (!hasRuntimeBinding(path.scope, path.node.name, path)) return path.node.name;
      return resolveAliasedGlobalName(path) ?? resolveDestructuredGlobalName(path);
    }
    if (!isMemberLike(path)) return null;
    const object = peelSkippableWrapperPath(path.get('object'));
    if (!isGlobalProxy(object)) return null;
    // staticMemberKeyName covers `globalThis.Map`, `globalThis['Map']` AND a SE-bearing key
    // `globalThis[(e++, 'Map')]` -> 'Map', returning null for dynamic keys (generic dispatch)
    return unmodifiedGlobalMember(staticMemberKeyName(path.node), path);
  }

  function unmodifiedGlobalMember(name, path) {
    return name && !isMutatedGlobalSlot(babelBindingAdapter, name, { node: path.node, path }) ? name : null;
  }

  // the instance the `.prototype` of the known constructor at the runtime-resolved target of `path` reads
  // as, or null
  function knownConstructorAt(path) {
    return resolvePrototypeInstance(resolveGlobalName(resolveRuntimeExpression(path)))
      ?? resolveGlobalSurfaceKeyPath(path, ['prototype']);
  }

  // `const { prototype: name } = ...` shape - `name` is bound to the init's `.prototype`.
  // peel AssignmentPattern wrapper on value: `const { prototype: P = Array.prototype } = Set`
  // still binds P to `.prototype` when the default is unreached at runtime
  function isDestructuredAsPrototype(bindingPath, name) {
    if (!t.isVariableDeclarator(bindingPath.node)) return false;
    const { id, init } = bindingPath.node;
    if (!t.isObjectPattern(id) || !init) return false;
    return id.properties.some(p => {
      if (!t.isObjectProperty(p) || p.computed || !keyMatchesName(p.key, 'prototype')) return false;
      const value = t.isAssignmentPattern(p.value) ? p.value.left : p.value;
      return t.isIdentifier(value) && value.name === name;
    });
  }

  // `.prototype` of a known constructor reads as an instance of it: we infer which
  // constructor's instance-methods are reachable here, and prototype objects host those.
  // direct `X.prototype` and member-init `const P = X.prototype` fall through resolvePath;
  // destructure `const { prototype: P } = X` doesn't (resolvePath skips patterns)
  function resolvePrototypeAsInstance(path) {
    if (isMemberLike(path)) {
      return resolveMemberPropertyName(path) === 'prototype'
        ? knownConstructorAt(path.get('object'))
        : null;
    }
    if (!t.isIdentifier(path.node)) return null;
    const binding = getScopeBinding({ scope: path.scope, name: path.node.name, path });
    if (!binding || binding.constantViolations?.length) return null;
    if (!isDestructuredAsPrototype(binding.path, path.node.name)) return null;
    return knownConstructorAt(binding.path.get('init'));
  }

  // `extends` accepts a broader set of shapes than plain `resolveGlobalName`:
  //  - TS / Flow expression wrappers (`(Base as any)`, `(Base!)`, `<Base>Foo`, `(Base satisfies Ctor)`)
  //  - computed proxy-global member (`globalThis['Array']`) - accepted by `memberKeyName`
  //  - post-rewrite proxy-global alias (`_globalThis.Array` after in-place rewrite) - the
  //    factory's `babelBindingAdapter` reports `polyfillHint` for alias names so
  //    `globalProxyMemberName` resolves the chain uniformly with the direct-globalThis shape
  function resolveSuperGlobalName(superPath) {
    const direct = resolveGlobalName(superPath);
    if (direct && resolveKnownConstructor(direct)) return direct;
    const hint = polyfillHintGlobalName(superPath);
    if (hint) return hint;
    if (direct) return direct;
    // `resolveGlobalName` already peels the full TS/Flow wrapper chain (`(Base as any)`, `Base!`,
    // `<Base>x`, `Base satisfies Ctor`) and resolves a bare global under it, so the only shape left to
    // try is a proxy-global MEMBER chain that `globalProxyMemberName` accepts beyond `resolveGlobalName`
    // (a computed proxy member `globalThis['Array']`, a post-rewrite alias `_globalThis.Array`)
    const peeled = peelSkippableWrapperPath(superPath)?.node;
    if (!peeled || (peeled.type !== 'MemberExpression' && peeled.type !== 'OptionalMemberExpression')) return null;
    return unmodifiedGlobalMember(globalProxyMemberName({
      node: peeled,
      scope: superPath.scope,
      adapter: babelBindingAdapter,
      path: superPath,
    }), superPath);
  }

  function resolveClassInheritance(classPath) {
    let current = classPath;
    let depth = MAX_DEPTH;
    while (depth--) {
      // BASE-LESS (no `extends`) - a plain class whose instances are plain objects. distinct from an
      // UNKNOWABLE super (an `extends` that does not resolve, below): base-less is DEFINITELY `Object`,
      // unknowable could be anything (incl. Array), so the latter must stay generic (null) to keep the
      // polyfill rather than masquerade as `Object` and suppress it.
      // the box stands for the class the walk STARTED at, not for the base whose walk produced it -
      // identity is the one slot that makes two boxes ONE type, so a base's stamp reads as `new Sub()`
      // agreeing with `Base` and with every SIBLING subclass, and hands a generic subclass the
      // non-generic base's identity where the family owes none at all
      const superPath = classSuperPath(current);
      if (!superPath.node) return boxForDeclaration('Object', classPath.node);
      const name = resolveSuperGlobalName(superPath);
      const base = name && resolveKnownConstructor(name);
      if (base) {
        // `class MyArr extends Array<string>` - the super's type argument is the element type
        // of the instance. resolve through same helper as `new Array<string>()` so the inner
        // flows into polyfill dispatch (`_atMaybeArray` over generic)
        const args = getHeritageTypeArgs(current.node);
        return args?.params
          ? resolveKnownContainerType({
            name,
            base,
            node: { typeParameters: args },
            innerResolver: p => resolveTypeAnnotation(p, current.scope),
          })
          : base;
      }
      current = resolveSuperClassPath(current);
      if (!current) return null;
    }
    return null;
  }

  // the global a binding's polyfill HINT names, for a position whose bare name resolved to none.
  // Our own render and a pass over that render spell ONE fact two ways, differing only in whether a
  // BINDING exists yet: the in-place rewrite of `Set` to `_Set` leaves the name unbound, so it comes
  // back as a global, while a pass over that output reads `_Set` as the ordinary import it has become
  // and resolves nothing. A resolver that asks the bare name alone therefore sees the first spelling
  // only - and the second pass then re-injects everything the ponyfill already carries, which is how
  // a `class extends Set` re-emitted `_values` for `this.values()` and a `new _Map()` receiver
  // re-emitted `_keys` for a method its own prototype has
  function polyfillHintGlobalName(path) {
    const aliasPath = peelSkippableWrapperPath(path);
    const hint = t.isIdentifier(aliasPath?.node)
      && babelBindingAdapter.getBindingPolyfillHint?.(aliasPath.scope, aliasPath.node.name, aliasPath);
    return hint && resolvePrototypeInstance(hint) ? hint : null;
  }

  // `isGlobalProxy` / `knownConstructorAt` stay cluster-private
  return {
    isGlobalProxy,
    polyfillHintGlobalName,
    resolveGlobalName,
    resolvePrototypeAsInstance,
    resolveClassInheritance,
  };
}
