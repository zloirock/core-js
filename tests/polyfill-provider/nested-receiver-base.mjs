// Decision tests for the nested-receiver extraction canon: `resolveNestedReceiverChain`
// (the pattern walk that names a hop chain and its root) runs through both parsers, and
// `resolveNestedReceiverBase` chooses the base from names and the original source binding.
// Name-only cases use a stub; loop identity and anchor consumers use both real adapters.
import {
  classifyDestructureLeafHost,
  firstPatternProp,
  instanceHopDispatch,
  resolveNestedDestructureReceiver,
  resolveNestedReceiverBase,
  resolveNestedReceiverChain,
  staticContainerReceiverName,
  typedNavClaimShape,
} from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { buildNestedDestructurePlan } from '../../packages/core-js-polyfill-provider/detect-usage/destructure-plan.js';
import { mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { proxyGlobalRootName, resolveObjectName } from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, finish, runBoth } = createChecker('nested-receiver-base');

// A hop's default is transparent to a leaf search; its fallback expression is never a pattern.
for (const source of [
  'const { Data: { at: method } = fallback() } = globalThis;',
  'const [{ self: { Data: { at: method } = fallback() } }] = [globalThis];',
  'const { Data: [{ at: method } = fallback()] } = source;',
]) runBoth('first leaf through a default', source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator');
  check(label, firstPatternProp(path.get('id'))?.node.key.name, 'at');
});

// User keys can hold instances on any receiver, including the realm and a function's own this.
for (const [name, source, claimed] of [
  ['realm lowercase', 'const { data: { at: method } } = this;', true],
  ['realm uppercase', 'const { Data: { at: method } } = this;', true],
  ['realm arrow', 'const read = () => { const { data: { at: method } } = this; };', true],
  ['realm assignment', 'let method; ({ data: { at: method } } = this);', true],
  ['realm sibling', 'const { Data: { at: method }, kept } = this;', false],
  ['realm alias', 'const realm = this; const { data: { at: method } } = realm;', true],
  ['realm alias captured outside a function', 'const realm = this; function read() { const { Data: { at: method } } = realm; }', true],
  ['named realm', 'const { data: { at: method } } = globalThis;', true],
  ['prefixed this', 'const { Data: { at: method } } = (before(), this);', true],
  ['prefixed named realm', 'const { Data: { at: method } } = (before(), globalThis);', true],
  ['decided realm fallback', 'const { Data: { at: method } } = globalThis || {};', true],
  ['decided realm nullish', 'const { Data: { at: method } } = globalThis ?? {};', true],
  ['decided realm conditional', 'const { Data: { at: method } } = true ? globalThis : {};', true],
  ['decided realm prefixed fallback', 'const { Data: { at: method } } = (before(), globalThis) || {};', true],
  ['prefixed decided realm fallback', 'const { Data: { at: method } } = (before(), globalThis || {});', true],
  ['conditional namespace stays anchored', 'const { Map: { name: method } } = true ? globalThis : {};', false],
  ['local this', 'function read() { const { data: { at: method } } = this; }', true],
  ['local uppercase', 'function read() { const { Data: { at: method } } = this; }', true],
  ['local alias', 'function read() { const realm = this; const { Data: { at: method } } = realm; }', true],
  ['local object', 'const source = { data: [] }; const { data: { at: method } } = source;', true],
]) runBoth(`typed nav/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(
    program,
    parser.name === 'babel' ? 'ObjectProperty' : 'Property',
    prop => prop.node.value?.name === 'method',
  );
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(label, typedNavClaimShape(path, { adapter, allowAssignmentHost: true }) !== null, claimed);
});

// Decided receiver facts name the realm before either emitter rewrites the initializer.
runBoth('chain/decided fallback names its realm', 'const { Data: { at: method } } = globalThis || {};', (parser, program, label) => {
  const path = parser.pickPath(
    program,
    parser.name === 'babel' ? 'ObjectProperty' : 'Property',
    prop => prop.node.value?.name === 'method',
  );
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(`${ label }/root`, resolveNestedReceiverChain(path, { soleSlots: true, adapter })?.root?.name, 'globalThis');
});

// A realm identity survives aliases and loop relocation; an ordinary function still owns its this.
for (const [name, source, realm] of [
  ['top-level this', 'use(this);', 'globalThis'],
  ['lexical arrow', 'const read = () => use(this);', 'globalThis'],
  ['own receiver', 'function read() { use(this); }', null],
  ['captured realm', 'const root = this; function read() { use(root); }', 'globalThis'],
  ['captured own receiver', 'function read() { const root = this; return () => use(root); }', null],
  ['realm loop element', 'for (const root of [this]) use(root);', 'globalThis'],
  ['mixed loop elements', 'for (const root of [this, other]) use(root);', null],
]) runBoth(`proxy identity/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'CallExpression', item => item.node.callee?.name === 'use');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(label, proxyGlobalRootName({ node: path.node.arguments[0], scope: path.scope, adapter, path }), realm);
});

// Erased declarations describe the external realm; runtime locals still shadow it.
for (const name of ['self', 'window', 'globalThis', 'global']) {
  for (const [declaration, expected] of [
    [`declare const ${ name }: any;`, name],
    [`declare var ${ name }: any;`, name],
    [`declare class ${ name } {}`, name],
    [`interface ${ name } { value: number }`, name],
    [`const ${ name } = {};`, null],
    [`let ${ name };`, null],
    [`namespace ${ name } { export const value = 1; }`, null],
    [`declare class ${ name } {} namespace ${ name } { export const value = 1; }`, null],
  ]) {
    const annotation = name === 'global' && declaration.startsWith('interface ')
      ? '// @ts-expect-error The DOM-only check does not declare the Node global value.\n' : '';
    runBoth(
      `realm declaration/${ declaration }`,
      `export {}; ${ declaration }\n${ annotation }const observed = ${ name };`,
      (parser, program, label) => {
        const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'observed');
        const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
        const ctx = { node: path.node.init, scope: path.scope, adapter, path };
        const binding = adapter.getBinding({ scope: path.scope, name, path });
        check(`${ label }/lookup`, proxyGlobalRootName(ctx), expected);
        check(`${ label }/supplied binding`, proxyGlobalRootName({ ...ctx, binding }), expected);
      },
    );
  }
}

function pickSymbolLeaf(adapter, prog) {
  const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
  return adapter.pickPath(prog, type, p => p.node.computed
    && p.node.key?.type === 'MemberExpression' && p.node.key.object?.name === 'Symbol');
}

// --- resolveNestedReceiverChain ---

// single hop: one plain key between the leaf and the declarator
runBoth('chain/single hop', 'const { inner: { [Symbol.iterator]: it } } = obj;', (adapter, prog, lbl) => {
  const chain = resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog));
  check(`${ lbl } root`, chain?.root?.name, 'obj');
  checkDeep(`${ lbl } keys`, chain?.keys, ['inner']);
});

// two hops keep source order
runBoth('chain/two hops ordered', 'const { a: { b: { [Symbol.iterator]: it } } } = obj;', (adapter, prog, lbl) => {
  checkDeep(`${ lbl } keys`, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog))?.keys, ['a', 'b']);
});

// an effectful init wrapper declines: the extraction discards the init, so a write or an
// SE prefix in it must keep the walk out (only PURE wrappers peel)
runBoth('chain/chain-assign init declines', 'let w; const { inner: { [Symbol.iterator]: it } } = (w = obj);', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});
runBoth('chain/seq-prefix init declines', 'const { inner: { [Symbol.iterator]: it } } = (se(), obj);', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});

// a computed hop key is unwalkable
runBoth('chain/computed hop declines', 'const { [k]: { [Symbol.iterator]: it } } = obj;', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});

// a leaf directly under the declarator has no hop chain to extract through
runBoth('chain/hopless leaf declines', 'const { [Symbol.iterator]: it } = obj;', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});

// a member-expression init is no identifier root: without the sole-read contract nothing may spell it
runBoth('chain/member init declines', 'const { inner: { [Symbol.iterator]: it } } = a.b;', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});

// --- a root the source COMPUTES: admitted only where the extraction is its sole reader ---

// a call / `new` / member-off-a-user-object / `this` root walks under `soleSlots` - the declarator
// dies whole with the claim, so the root is evaluated exactly once, as the source evaluates it
for (const [id, init, type] of [
  ['call', 'mk()', 'CallExpression'],
  ['new', 'new C()', 'NewExpression'],
  ['user member', 'holder.p', 'MemberExpression'],
]) {
  runBoth(`chain/opaque ${ id } root walks under sole slots`, `const { inner: { [Symbol.iterator]: it } } = ${ init };`, (adapter, prog, lbl) => {
    const chain = resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true });
    check(`${ lbl } root`, chain?.root?.type, type);
    checkDeep(`${ lbl } keys`, chain?.keys, ['inner']);
  });
}
runBoth('chain/this root walks under sole slots', 'function f() { const { inner: { [Symbol.iterator]: it } } = this; }', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true })?.root?.type, 'ThisExpression');
});

// ... a leaf sibling rides the same single read (the twin evaluates the root once into its memo)
runBoth('chain/opaque root keeps leaf siblings', 'const { inner: { [Symbol.iterator]: it, other } } = mk();', (adapter, prog, lbl) => {
  const chain = resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true, allowLeafSiblings: true });
  check(lbl, chain?.root?.type, 'CallExpression');
});

// A host sibling reads the root again, so an opaque root needs a capture.
runBoth('chain/opaque root declines beside a host sibling', 'const { inner: { [Symbol.iterator]: it }, keep } = mk();', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true }), null);
});
runBoth('chain/free identifier root keeps a host sibling', 'const { inner: { [Symbol.iterator]: it }, keep } = obj;', (parser, prog, lbl) => {
  const leaf = pickSymbolLeaf(parser, prog);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(lbl, resolveNestedReceiverChain(leaf, { soleSlots: true, adapter })?.root?.name, 'obj');
  check(lbl, resolveNestedReceiverChain(leaf, { soleSlots: true, rootMemoized: true, adapter })?.root?.name, 'obj');
});
runBoth('chain/constant identifier root keeps a host sibling', 'const obj = {}; const { inner: { [Symbol.iterator]: it }, keep } = obj;', (parser, prog, lbl) => {
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(parser, prog), { soleSlots: true, adapter })?.root?.name, 'obj');
});

// ... and without the sole-read contract an opaque root stays out entirely
runBoth('chain/opaque root declines without sole slots', 'const { inner: { [Symbol.iterator]: it } } = mk();', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});

// a LITERAL root is the pairing walk's (it reads through to the element) - not an opaque root
runBoth('chain/literal root declines', 'const { inner: { [Symbol.iterator]: it } } = { inner: obj };', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true }), null);
});

// a nav INTO the built-in namespace UNFOLDS onto its identifier root, its hops joining the keys:
// `{ inner: ... } = globalThis.Array` walks as `{ Array: { inner: ... } } = globalThis`
runBoth('chain/built-in nav root unfolds', 'const { inner: { [Symbol.iterator]: it } } = globalThis.Array;', (adapter, prog, lbl) => {
  const chain = resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true });
  check(`${ lbl } root`, chain?.root?.name, 'globalThis');
  checkDeep(`${ lbl } keys`, chain?.keys, ['Array', 'inner']);
  check(`${ lbl } spelling is the identifier`, chain?.rootSpelling, chain?.root);
});

// ... unless the WHOLE nav still names a built-in surface - that shape is the flatten's, not this walk's
runBoth('chain/built-in surface nav declines', 'const { prototype: { [Symbol.iterator]: it } } = globalThis.Array;', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true }), null);
});
// An optional USER member remains opaque, with the short-circuit sealed inside its sole read.
runBoth('chain/optional member root keeps its spelling', 'const { inner: { [Symbol.iterator]: it } } = holder?.p;', (adapter, prog, lbl) => {
  const chain = resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog), { soleSlots: true });
  check(`${ lbl } optional root`, chain?.root?.optional, true);
  checkDeep(`${ lbl } keys`, chain?.keys, ['inner']);
});

// an assignment host is outside the walk's contract
runBoth('chain/assignment host declines', 'let it; ({ inner: { [Symbol.iterator]: it } } = obj);', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});

// an inner default changes value capture
runBoth('chain/inner default declines', 'const { inner: { [Symbol.iterator]: it } = {} } = obj;', (adapter, prog, lbl) => {
  check(lbl, resolveNestedReceiverChain(pickSymbolLeaf(adapter, prog)), null);
});

// --- resolveNestedReceiverBase ---

// the ONE adapter hook the mutation helpers consult is `isMutatedStatic`: a mutated global
// SLOT is spelled `('globalThis', name)` through it, so the stub carries just that surface
const PURE = {
  self: { entry: 'self', hintName: 'self' },
  globalThis: { entry: 'global-this', hintName: 'globalThis' },
  Map: { entry: 'map/constructor', hintName: 'Map' },
};
function stubAdapter(mutatedStatics = []) {
  return { isMutatedStatic: (object, key) => mutatedStatics.some(([o, k]) => o === object && k === key) };
}
function base(args) {
  return resolveNestedReceiverBase({ resolveGlobalPolyfill: name => PURE[name] ?? null, ...args });
}

// A resolved realm value is not permission to replace the loop's source binding.
for (const [name, source, expected] of [
  ['one value', 'for (const realm of [globalThis]) use(realm);', 'realm'],
  ['same values', 'for (const realm of [globalThis, globalThis]) use(realm);', 'realm'],
  ['lexical this', 'for (const realm of [this]) use(realm);', 'realm'],
  ['closure', 'for (const realm of [globalThis]) { const read = () => use(realm); read(); }', 'realm'],
  ['ordinary alias', 'const realm = globalThis; use(realm);', 'globalThis'],
  ['shadowed loop name', 'for (const realm of [globalThis]) { const read = realm => use(realm); }', null],
  ['different values', 'for (const realm of [globalThis, other]) use(realm);', null],
  ['written', 'for (let realm of [globalThis]) { realm = other; use(realm); }', null],
  ['shadowed global', 'function read(globalThis) { for (const realm of [globalThis]) use(realm); }', null],
]) runBoth(`base/source/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'CallExpression', item => item.node.callee.name === 'use');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const read = { node: path.node.arguments[0], scope: path.scope, path, adapter };
  const alias = proxyGlobalRootName(read);
  check(`${ label }/realm proof`, alias, expected === null ? null : 'globalThis');
  if (!alias) return;
  const before = JSON.stringify(program.node);
  for (const [keys, expectedKeys] of [
    [[], []],
    [['Array', 'prototype'], ['Array', 'prototype']],
    [['self', 'Array', 'prototype'], ['Array', 'prototype']],
    [['globalThis', 'self', 'Array', 'prototype'], ['Array', 'prototype']],
  ]) {
    const options = { rootName: alias, keys, read, adapter };
    const resolved = base(options);
    check(`${ label }/${ keys }/selected root`, resolved.name ?? resolved.pure?.hintName, expected);
    checkDeep(`${ label }/${ keys }/source navigation`, resolved.path, expectedKeys);
    checkDeep(`${ label }/${ keys }/repeat query`, base(options), resolved);
  }
  for (const [keys, entry] of [[['Map'], 'map/constructor'], [['Array', 'from'], 'array/from']]) {
    const resolved = base({
      rootName: alias,
      keys,
      read,
      adapter,
      resolveStaticPolyfill: (object, key) => object === 'Array' && key === 'from' ? { entry: 'array/from' } : null,
    });
    check(`${ label }/${ keys }/independent entry still wins`, resolved.pure?.entry, entry);
    checkDeep(`${ label }/${ keys }/no navigation through a constructor entry`, resolved.path, []);
  }
  check(`${ label }/query preserves source`, JSON.stringify(program.node), before);
});

// An anchor with a claim consumes the same base choice before nested leaves run.
// Without a claim, the original nested pattern needs no early anchor, even with a realm import.
for (const loop of [false, true]) for (const imported of [false, true]) for (const claim of [false, true]) {
  const declaration = `const { Array: { ${ claim ? 'from' : 'prototype: { at }' } } } = realm;`;
  runBoth(
    `base/anchor/loop=${ loop }/import=${ imported }/claim=${ claim }`,
    loop ? `for (const realm of [globalThis]) { ${ declaration } }` : `const realm = globalThis; ${ declaration }`,
    (parser, program, label) => {
      const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.type === 'ObjectPattern');
      const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
      const options = {
        declarator: path.node,
        scope: path.scope,
        path,
        adapter,
        resolvePure: meta => claim && meta.object === 'Array' && meta.key === 'from' ? { entry: 'array/from' } : null,
        resolveGlobalPolyfill: name => imported ? PURE[name] ?? null : null,
      };
      const before = JSON.stringify(path.node);
      buildNestedDestructurePlan(options);
      const plan = buildNestedDestructurePlan(options);
      check(`${ label }/anchor`, plan?.anchor, claim ? 'Array' : undefined);
      check(
        `${ label }/selected source`,
        plan?.receiverNode?.name ?? plan?.receiverPure?.hintName ?? plan?.receiver,
        claim ? loop ? 'realm' : 'globalThis' : undefined,
      );
      check(`${ label }/source preserved`, JSON.stringify(path.node), before);
    },
  );
}

// a bound root reads raw whatever its name - even one shadowing a pure-resolvable global; the
// root's BINDING is what says so (a user binding carries no polyfill hint)
checkDeep('base/bound proxy-named root reads raw', base({ rootName: 'self', keys: ['inner'], binding: {}, adapter: stubAdapter() }), { name: 'self', path: ['inner'] });

// ... and the alias this plugin minted for a global (hinted with the global it holds - the swapped
// `_globalThis`, the anchored `_Map`) takes a STATIC answer through the global's own name, the narrow
// constructor entry never read through; every other read stays raw off the alias, the live binding
checkDeep(
  'base/minted proxy alias keeps the raw read short of a static',
  base({ rootName: '_globalThis', keys: ['self', 'inner'], binding: { polyfillHint: 'globalThis' }, adapter: stubAdapter() }),
  { name: '_globalThis', path: ['self', 'inner'] },
);
checkDeep(
  'base/minted ctor alias keeps the raw read short of a static',
  base({ rootName: '_Map', keys: ['x'], binding: { polyfillHint: 'Map' }, adapter: stubAdapter() }),
  { name: '_Map', path: ['x'] },
);
checkDeep(
  'base/minted alias with a member hint stays raw',
  base({ rootName: '_Array$of', keys: ['x'], binding: { polyfillHint: 'Array.of' }, adapter: stubAdapter() }),
  { name: '_Array$of', path: ['x'] },
);

// an unbound user root reads raw through its own name
checkDeep('base/user root reads raw', base({ rootName: 'obj', keys: ['inner'], adapter: stubAdapter() }), { name: 'obj', path: ['inner'] });

// a pristine proxy root with a pure entry substitutes it
checkDeep('base/pristine self substitutes pure', base({ rootName: 'self', keys: ['inner'], adapter: stubAdapter() }), { pure: PURE.self, path: ['inner'] });

// a pristine proxy root without one stays bare
checkDeep('base/pristine window stays bare', base({ rootName: 'window', keys: ['inner'], adapter: stubAdapter() }), { name: 'window', path: ['inner'] });

// A mutated root stays raw: an extraction can read it without substituting the pristine realm.
checkDeep(
  'base/mutated proxy root stays raw',
  base({ rootName: 'self', keys: ['inner'], adapter: stubAdapter([['globalThis', 'self']]) }),
  { name: 'self', path: ['inner'] },
);

// a pristine proxy HOP is pure navigation and drops
checkDeep('base/pristine proxy hop drops', base({ rootName: 'globalThis', keys: ['self', 'inner'], adapter: stubAdapter() }), { pure: PURE.globalThis, path: ['inner'] });

// an all-proxy chain collapses onto the root's own pure import
checkDeep('base/all-proxy chain collapses', base({ rootName: 'globalThis', keys: ['self'], adapter: stubAdapter() }), { pure: PURE.globalThis, path: [] });

// ... and declines when that root has no pure entry
check('base/all-proxy chain without root pure declines', base({ rootName: 'window', keys: ['self'], adapter: stubAdapter() }), null);

// a mutated proxy HOP is the user's replacement - it stays a raw key, not pure navigation
checkDeep(
  'base/mutated proxy hop stays a key',
  base({ rootName: 'globalThis', keys: ['self', 'inner'], adapter: stubAdapter([['globalThis', 'self']]) }),
  { pure: PURE.globalThis, path: ['self', 'inner'] },
);

// a missing-able ctor hop under a proxy root reads through its pure constructor
checkDeep('base/ctor hop substitutes pure', base({ rootName: 'globalThis', keys: ['Map', 'x'], adapter: stubAdapter() }), { pure: PURE.Map, ctor: 'Map', path: ['x'] });

// ... unless that ctor slot is mutated - the raw proxy member keeps the user's shim
checkDeep(
  'base/mutated ctor hop reads raw proxy member',
  base({ rootName: 'globalThis', keys: ['Map', 'x'], adapter: stubAdapter([['globalThis', 'Map']]) }),
  { pure: PURE.globalThis, path: ['Map', 'x'] },
);

// an unbound ctor ROOT reads through its pure constructor
checkDeep('base/ctor root substitutes pure', base({ rootName: 'Map', keys: ['x'], adapter: stubAdapter() }), { pure: PURE.Map, ctor: 'Map', path: ['x'] });

// a root with no NAME (the chain walk's call / `new` / member root) is the caller's to spell:
// the answer is the path alone
checkDeep(
  'base/nameless root answers the path',
  base({ rootName: undefined, keys: ['inner'], adapter: stubAdapter() }),
  { name: null, path: ['inner'] },
);

// --- the trailing STATIC: a nav ending on a polyfillable static reads that static's ponyfill ---

const OF = { entry: 'array/of', hintName: 'Array$of' };
function staticOf(ctor, key) {
  return ctor === 'Array' && key === 'of' ? OF : null;
}

// off a bare ctor root and through a proxy root alike, whether or not the ctor has a pure of its own
checkDeep(
  'base/static off ctor root',
  base({ rootName: 'Array', keys: ['of'], adapter: stubAdapter(), resolveStaticPolyfill: staticOf }),
  { pure: OF, path: [], static: true },
);
checkDeep(
  'base/static through proxy root',
  base({ rootName: 'globalThis', keys: ['Array', 'of'], adapter: stubAdapter(), resolveStaticPolyfill: staticOf }),
  { pure: OF, path: [], static: true },
);
// ... and through the minted proxy alias, after the identifier swap already ran, and off the minted
// constructor alias an anchored residual reads (`({ groupBy: { name } } = _Map)`)
checkDeep(
  'base/static through minted proxy alias',
  base({ rootName: '_globalThis', keys: ['Array', 'of'], binding: { polyfillHint: 'globalThis' }, adapter: stubAdapter(), resolveStaticPolyfill: staticOf }),
  { pure: OF, path: [], static: true },
);
const GROUP_BY = { entry: 'map/group-by', hintName: 'Map$groupBy' };
checkDeep(
  'base/static off minted ctor alias',
  base({
    rootName: '_Map',
    keys: ['groupBy'],
    binding: { polyfillHint: 'Map' },
    adapter: stubAdapter(),
    resolveStaticPolyfill: (ctor, key) => ctor === 'Map' && key === 'groupBy' ? GROUP_BY : null,
  }),
  { pure: GROUP_BY, path: [], static: true },
);

// a key the resolver does not name keeps the ctor / raw answer
checkDeep(
  'base/non-static key keeps the raw read',
  base({ rootName: 'Array', keys: ['prototype'], adapter: stubAdapter(), resolveStaticPolyfill: staticOf }),
  { name: 'Array', path: ['prototype'] },
);
checkDeep(
  'base/ctor pure wins where no static answers',
  base({ rootName: 'Map', keys: ['x'], adapter: stubAdapter(), resolveStaticPolyfill: staticOf }),
  { pure: PURE.Map, ctor: 'Map', path: ['x'] },
);

// a member of the constructor's own VALUE - a function's `name` - dispatches off the constructor, asked
// with the hint a static read of it carries; a static of it, or a name that is no static placement,
// answers nothing (`instanceHopDispatch`)
const NAME_DISPATCH = { kind: 'instance', entry: 'function/instance/name', hintName: 'nameMaybeFunction' };
function dispatchPure(meta) {
  if (meta.key === 'name' && meta.receiverHint === 'function') return NAME_DISPATCH;
  return meta.object === 'Map' && meta.key === 'groupBy' ? { kind: 'static', ...GROUP_BY } : null;
}
checkDeep('dispatch/function member off a ctor', instanceHopDispatch({ ctorName: 'Map', key: 'name', resolvePure: dispatchPure }), NAME_DISPATCH);
check('dispatch/static of the ctor', instanceHopDispatch({ ctorName: 'Map', key: 'groupBy', resolvePure: dispatchPure }), null);
check('dispatch/no static placement', instanceHopDispatch({ ctorName: 'box', key: 'name', resolvePure: dispatchPure }), null);
check('dispatch/computed key', instanceHopDispatch({ ctorName: 'Map', key: null, resolvePure: dispatchPure }), null);

// a mutated static slot keeps the user's own value on the raw read, and so does a mutated ctor slot
checkDeep(
  'base/mutated static stays raw',
  base({ rootName: 'Array', keys: ['of'], adapter: stubAdapter([['Array', 'of']]), resolveStaticPolyfill: staticOf }),
  { name: 'Array', path: ['of'] },
);
checkDeep(
  'base/mutated ctor hop stays raw through the proxy',
  base({ rootName: 'globalThis', keys: ['Array', 'of'], adapter: stubAdapter([['globalThis', 'Array']]), resolveStaticPolyfill: staticOf }),
  { pure: PURE.globalThis, path: ['Array', 'of'] },
);

// a caller that asks no static question gets none - the synth passthrough answers for keys its plan
// already judged
checkDeep(
  'base/no static resolver, no static answer',
  base({ rootName: 'Array', keys: ['of'], adapter: stubAdapter() }),
  { name: 'Array', path: ['of'] },
);

// --- resolveNestedDestructureReceiver: the memo belongs to the plugin INSTANCE, not the node ---

// the receiver verdict is method- and adapter-dependent, so a node-keyed memo lets a second plugin
// instance over ONE tree replay the first one's answer. the direction that matters is the unsafe
// one - a pure instance inheriting usage-global's "inject if it might be needed" for a rewrite that
// may only be made on certainty - so the two adapters here differ in exactly what they may resolve
{
  function nestedAdapter(mutatedProxySlot) {
    return {
      method: 'usage-global',
      isStringLiteral(node) { return node.type === 'StringLiteral' || (node.type === 'Literal' && typeof node.value === 'string'); },
      getStringValue(node) { return node.value; },
      hasBinding({ scope, name }) { return !!scope?.getBinding?.(name); },
      getBinding({ scope, name }) { return scope?.getBinding?.(name) ?? null; },
      isMutatedStatic(object, key) { return object === 'globalThis' && key === mutatedProxySlot; },
    };
  }
  runBoth('nested receiver/one tree, two instances answer apart', 'const { Array: { from } } = globalThis;', (adapter, prog, lbl) => {
    const type = adapter.name === 'babel' ? 'ObjectProperty' : 'Property';
    const outer = adapter.pickPath(prog, type, p => p.node.key?.name === 'Array');
    const pristine = nestedAdapter(null);
    // the pristine instance answers first and seeds any memo behind the call
    check(`${ lbl } pristine instance`, resolveNestedDestructureReceiver(outer, pristine), 'Array');
    // ... and an instance for which the file overwrote that very slot must NOT be served it
    check(`${ lbl } mutated-slot instance`, resolveNestedDestructureReceiver(outer, nestedAdapter('Array')), null);
    // the first instance keeps its own answer after the second asked
    check(`${ lbl } pristine instance again`, resolveNestedDestructureReceiver(outer, pristine), 'Array');
  });
}

// Guard-only candidates survive a capture without freezing an unresolved primary.
runBoth(
  'nested receiver/guard candidates survive capture',
  'const known = { get w() { mark(); return Object; } }; const [{ w: { is } }] = [known];',
  (parser, program, label) => {
    const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
    const outer = parser.pickPath(program, type, path => path.node.key?.name === 'w' && path.parentPath.node.type === 'ObjectPattern');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const original = [];
    check(`${ label }/original primary`, resolveNestedDestructureReceiver(outer, adapter, original), null);
    checkDeep(`${ label }/original candidates`, original, ['Object']);
    const host = outer.findParent(path => path.node.type === 'VariableDeclarator');
    host.node.init = { type: 'Identifier', name: 'captured' };
    const retained = [];
    check(`${ label }/captured primary`, resolveNestedDestructureReceiver(outer, adapter, retained), null);
    checkDeep(`${ label }/captured candidates`, retained, ['Object']);
    const independent = [];
    const another = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    resolveNestedDestructureReceiver(outer, another, independent);
    checkDeep(`${ label }/another instance`, independent, []);
  },
);

// --- resolveNestedDestructureReceiver: an ARRAY PATTERN under a key ---

// the wrapper indexes the level the key reached, so the hops descend in runtime order (the key,
// then the index) through a bound container, a call yielding one and a slot the callee fills from a
// parameter - and only an array LITERAL at that level answers: an object with a numeric key, a
// repositioned, truncated or written level keep the leaf receiver-less, since the source throws or
// reads the replacement there. the leaf's host is classified the way the funnel classifies it, and
// the census the real adapters consult is collected from the file
for (const [name, source, expected] of [
  ['bound container', 'const w = { k: [Array] }; const { k: [{ from }] } = w;', 'Array'],
  ['call yielding the container', 'const f = () => ({ k: [Array] }); const { k: [{ from }] } = f();', 'Array'],
  ['parameter slot under the key', 'const g = x => ({ k: [1, x] }); const { k: [, { from }] } = g(Array);', 'Array'],
  ['nested wrappers under the key', 'const w = { k: [[Array]] }; const { k: [[{ from }]] } = w;', 'Array'],
  ['wrapper above and under the key', 'const w = [{ k: [Array] }]; const [{ k: [{ from }] }] = w;', 'Array'],
  ['for-of head', 'const w = { k: [Array] }; for (const { k: [{ from }] } of [w]) use(from);', 'Array'],
  ['parameter default', 'const w = { k: [Array] }; function g({ k: [{ from }] } = w) { use(from); }', 'Array'],
  ['object where the pattern iterates', 'const w = { k: { 0: Array } }; const { k: [{ from }] } = w;', null],
  ['repositioned level', 'const w = { k: [Array] }; w.k.unshift(x); const { k: [{ from }] } = w;', null],
  ['repositioned through a hop spelling', 'const w = { k: [Array] }; w.k.unshift.call(w.k, x); const { k: [{ from }] } = w;', null],
  ['truncated level', 'const w = { k: [Array] }; w.k.length = 0; const { k: [{ from }] } = w;', null],
  ['written slot', 'const w = { k: [Array] }; w.k[0] = x; const { k: [{ from }] } = w;', null],
  ['replaced level', 'const w = { k: [Array] }; w.k = [x]; const { k: [{ from }] } = w;', null],
]) runBoth(`keyed wrapper/${ name }`, source, (parser, prog, lbl) => {
  const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
  const leaf = parser.pickPath(prog, type, p => p.node.key?.name === 'from');
  const census = collectFileCensus(prog.node, [mutationShapesReducer()]);
  const options = {
    method: 'usage-pure',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  };
  const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
  const descriptor = classifyDestructureLeafHost({ objectPattern: leaf.parentPath });
  check(`${ lbl } host`, descriptor.host, 'nested');
  check(`${ lbl } receiver`, resolveNestedDestructureReceiver(descriptor.outerProp, adapter, null, { leafPattern: descriptor.objectPattern }), expected);
});

// a for-of HEAD over SEVERAL elements has no single receiver: each element is resolved in its own
// right (`element`), uncached, and a name bound to a call reads as the container the call yields
for (const [name, source, expected] of [
  ['two elements, keyed wrapper', 'const w = { k: [Array] }; const f = () => ({ k: [Array] }); for (const { k: [{ from }] } of [w, f()]) use(from);', ['Array', 'Array']],
  ['two elements, one opaque', 'const w = { k: [Array] }; for (const { k: [{ from }] } of [w, other]) use(from);', ['Array', null]],
  ['alias of a call', 'const f = () => ({ k: [Array] }); const w = f(); const { k: [{ from }] } = w;', ['Array']],
  ['alias of a call, parameter slot', 'const g = x => ({ k: [x] }); const w = g(Array); const { k: [{ from }] } = w;', ['Array']],
]) runBoth(`keyed wrapper per element/${ name }`, source, (parser, prog, lbl) => {
  const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
  const leaf = parser.pickPath(prog, type, p => p.node.key?.name === 'from');
  const census = collectFileCensus(prog.node, [mutationShapesReducer()]);
  const options = {
    method: 'usage-pure',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  };
  const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
  const descriptor = classifyDestructureLeafHost({ objectPattern: leaf.parentPath });
  const head = parser.pickPath(prog, 'ForOfStatement');
  const elements = head ? head.node.right.elements : [null];
  checkDeep(
    `${ lbl } receivers`,
    elements.map(element => resolveNestedDestructureReceiver(
      descriptor.outerProp,
      adapter,
      null,
      { leafPattern: descriptor.objectPattern, element },
    )),
    expected,
  );
});

// a receiver an inner DEFAULT supplies answers the arm that takes it: where the source may supply the
// slot as well, usage-global's union keeps a typeless candidate for that arm beside the name - at the
// leaf's own level and at a level above it alike. a source that provably lacks the slot leaves the
// default the only arm, and usage-pure asks nothing of the union
for (const [name, source, method, expected] of [
  ['own level over an opaque source', 'function f(o) { const { A: { at: x } = Map } = o; }', 'usage-global', ['Map', [null]]],
  ['level above over an opaque source', 'function f(o) { const { A: { B: { at: x } } = { B: Iterator } } = o; }', 'usage-global', ['Iterator', [null]]],
  ['own level over a present slot', 'const { A: { at: x } = Math } = { A: [1] };', 'usage-global', [null, []]],
  ['own level over an absent slot', 'const { A: { at: x } = Math } = {};', 'usage-global', ['Math', []]],
  ['own level in usage-pure', 'function f(o) { const { A: { at: x } = Map } = o; }', 'usage-pure', ['Map', []]],
]) runBoth(`inner default arms/${ name }`, source, (parser, prog, lbl) => {
  const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
  const leaf = parser.pickPath(prog, type, p => p.node.key?.name === 'at');
  const census = collectFileCensus(prog.node, [mutationShapesReducer()]);
  const options = {
    method,
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  };
  const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
  const descriptor = classifyDestructureLeafHost({ objectPattern: leaf.parentPath });
  const union = [];
  const receiver = resolveNestedDestructureReceiver(descriptor.outerProp, adapter, union, { leafPattern: descriptor.objectPattern });
  checkDeep(`${ lbl } receiver and union`, [receiver, union], expected);
});

// a `||` / `??` whose LEFT spells no proxy hands identification to a proxy-carrying right - unless
// that left is always truthy (a container, bound or returned by an inline IIFE): the right is dead
// then, and the leaf reads the left's own slot - certain off a bound literal, a candidate off a call
for (const [name, source, expected] of [
  ['container left', 'const box = { Math }; const { Math: { cbrt: v } } = box || globalThis;', ['Math', []]],
  ['IIFE-returned container left', 'const box = { Math }; const { Math: { cbrt: v } } = (() => box)() || globalThis;', [null, ['Math']]],
  ['possibly falsy left', 'const { Math: { cbrt: v } } = m || globalThis;', ['Math', []]],
  ['nullish test over a member left', 'const { Math: { cbrt: v } } = obj.p ?? globalThis;', ['Math', []]],
]) runBoth(`dead fallback arm/${ name }`, source, (parser, prog, lbl) => {
  const type = parser.name === 'babel' ? 'ObjectProperty' : 'Property';
  const leaf = parser.pickPath(prog, type, p => p.node.key?.name === 'cbrt');
  const census = collectFileCensus(prog.node, [mutationShapesReducer()]);
  const options = {
    method: 'usage-pure',
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
  };
  const adapter = parser.name === 'babel' ? createBabelAdapter(options) : createEstreeAdapter(options);
  const descriptor = classifyDestructureLeafHost({ objectPattern: leaf.parentPath });
  const union = [];
  const receiver = resolveNestedDestructureReceiver(descriptor.outerProp, adapter, union, { leafPattern: descriptor.objectPattern });
  checkDeep(`${ lbl } receiver and union`, [receiver, union], expected);
});

// Container fallback must refuse the same effectful realm hop as the name walk.
for (const method of ['usage-global', 'usage-pure']) {
  for (const receiver of [
    'globalThis',
    '(prefix(), globalThis)',
    'realm',
    '(prefix(), realm)',
    '(realm = globalThis, realm)',
    '(prefix(), realm = globalThis, realm)',
  ]) {
    const declaration = receiver.includes('realm =') ? 'let realm;' : 'const realm = globalThis;';
    for (const key of ['"self"', '(key(), "self")']) {
      runBoth(
        `realm container key/${ method }/${ receiver }/${ key }`,
        `${ declaration } use(${ receiver }[${ key }].Array);`,
        (parser, program, label) => {
          const path = parser.pickPath(program, 'CallExpression', item => item.node.callee.name === 'use');
          const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
          const result = resolveObjectName({ objectNode: path.node.arguments[0], scope: path.scope, path, adapter });
          check(label, result, method === 'usage-pure' && key.startsWith('(') ? null : 'Array');
        },
      );
      runBoth(
        `realm container alias/${ method }/${ receiver }/${ key }`,
        `${ declaration } const selected = ${ receiver }[${ key }].Array; use(selected);`,
        (parser, program, label) => {
          const path = parser.pickPath(program, 'CallExpression', item => item.node.callee.name === 'use');
          const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
          const result = staticContainerReceiverName({ node: path.node.arguments[0], scope: path.scope, path, adapter });
          check(label, result, method === 'usage-pure' && key.startsWith('(') ? null : 'Array');
        },
      );
    }
  }
}

finish();
