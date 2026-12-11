import knownBuiltInReturnTypes from '@core-js/compat/known-built-in-return-types' with { type: 'json' };
import {
  dropDeadSequenceElements,
  isValidIdentifierName,
  PRIMITIVE_LITERAL_TYPES,
  markGeneratedMemoDeclarator,
  mutatedStaticKey,
  markRenderedMethodCallMember,
  markRenderedStoredValue,
  markRenderedProbeRead,
  callArgumentMayBeObserved,
  callResultIsChainBase,
  classifyReceiverSE,
  isReusableReceiver,
  isCallShape,
  isMemberAccessNode,
  memberKeyName,
  isMemberWriteHost,
  isRestProperty,
  foldedPropertyKeyName,
  patternSlotTarget,
  peelParenAndTSParentPath,
  isThisReceiver,
  mayHaveSideEffects,
  optionalCallReceiverGuard,
  observableSequenceElements,
  peelNestedSequenceExpressions,
  propertyKeyName,
  receiverCarriesLiveOptional,
  receiverSpineChild,
  sequenceTailRunAbove,
  nestedSequenceValueSpelling,
  subtreeContainsNode,
  noteRenderRetiredWrites,
  unwrapRuntimeExpr,
  namespaceBindingDepths,
  nodePositionKey,
  takeNamespacePatterns,
  walkPatternIdentifiers,
} from './helpers/ast-patterns.js';
import { observablePrefixElements, observablePrefixOperand, pureInstanceMethod, resolveKey } from './detect-usage/resolve.js';
import {
  implementsPrototypeMethod,
  isKnownGlobalName,
  staticMethodType,
  staticMethodUsesReceiver,
  symbolStaticMeta,
} from './detect-usage/globals.js';
import { hasInheritedConstructorFamily, resolve as resolveBuiltIn } from './index.js';
import { PRIMITIVE_WRAPPERS } from './resolve-node-type/base.js';
import { polyfillOrderComparator, sortByPolyfillOrder } from './plugin-options/inject.js';

// the render canon's node factory - the one place emitted nodes take shape, in the
// canonical ESTree dialect. unplugin inserts these nodes as is; the babel binding converts
// them at the insertion boundary (its `internals/estree-to-babel.js`, total over exactly
// this vocabulary). names mirror @babel/types so the mapping reads at a glance;
// estree-toolkit's builders are not used here because they carry validation weight and no
// `raw` control (quote spelling parity)
export function identifier(name) {
  return { type: 'Identifier', name };
}

// `raw` is the printer's PREFERRED spelling, and only a string needs one from us: esrap
// quotes with `'` by default and babel prints `"`, so a path / key spells its own; every
// other value the printer derives itself, correctly - `JSON.stringify` would not (it THROWS
// on a bigint and answers `null` for NaN / Infinity, a different value than the node holds).
// the domain is what a PARSER can put in a `Literal`:
// negatives never parse into one (`-5` is a unary minus over `5`) and are spelled by
// composition, never smuggled through a Literal - and `-0` both printers would derive from
// the value as `"0"`, a wrong VALUE, so minting any of them throws
export function literal(value) {
  if (typeof value === 'string') return {
    type: 'Literal',
    value,
    raw: JSON.stringify(value).replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029'),
  };
  if (typeof value === 'number' && (value < 0 || Object.is(value, -0))) {
    throw new TypeError(`[builders] negative number outside the canonical Literal domain: ${ value }`);
  }
  if (typeof value === 'bigint' && value < 0n) {
    throw new TypeError(`[builders] negative bigint outside the canonical Literal domain: ${ value }n`);
  }
  if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean' || value === null) {
    return { type: 'Literal', value };
  }
  throw new TypeError(`[builders] value outside the canonical Literal domain: ${ typeof value }`);
}

export function expressionStatement(expression) {
  return { type: 'ExpressionStatement', expression };
}

export function blockStatement(body) {
  return { type: 'BlockStatement', body };
}

// A generated value lookup can be added after the host has already lowered the source to ES5.
function returningFunction(params, argument) {
  const body = blockStatement([{ type: 'ReturnStatement', argument }]);
  return { type: 'FunctionExpression', id: null, params, generator: false, async: false, body };
}

// A computed parameter preserves native Get and its receiver without creating another
// statically named source claim when either host revisits the generated expression.
export function renderNativeGet(receiver, key) {
  const object = identifier('object');
  const property = identifier('key');
  return callExpression(returningFunction([object, property], memberExpression(object, property, { computed: true })), [receiver, key]);
}

export function callExpression(callee, args, { optional = false } = {}) {
  return { type: 'CallExpression', callee, arguments: args, optional };
}

export function memberExpression(object, property, { computed = false, optional = false } = {}) {
  return { type: 'MemberExpression', object, property, computed, optional };
}

// The declaration is hoisted without reading the global before source or cyclic module evaluation.
export function renderObjectAccessor(name) {
  return { ...returningFunction([], identifier('Object')), type: 'FunctionDeclaration', id: identifier(name) };
}

function intrinsicObjectConstructor() {
  return memberExpression(objectExpression([]), identifier('constructor'));
}

// Only constructor-generic statics need the original class as this. A direct call
// still evaluates a named class before the key and arguments (including its TDZ).
export function renderInheritedStaticCall(meta, imported, args, embed) {
  if (staticMethodUsesReceiver(meta.object, meta.key)) {
    const call = renderMethodCall(planMethodCall({
      receiver: meta.inheritedReceiver ?? { type: 'ThisExpression' },
      prepared: true,
      methodGuarded: true,
      args,
    }), { lookup: imported, embed });
    return { call, effects: meta.inheritedCallEffects ?? meta.sideEffects };
  }
  const call = callExpression(imported, args.map(arg => embed(arg, 'argument')));
  return { call, effects: meta.inheritedReadEffects ?? meta.sideEffects };
}

// Capture the original method before a source write can replace it.
export function renderNativeStaticMethod(owner, key, injectImport) {
  const realm = identifier(injectImport('global-this', 'globalThis'));
  if (owner === 'globalThis') return callExpression(identifier(injectImport('reflect/get', 'Reflect$get')), [realm, literal(key)]);
  // Keep the native constructor even when another pass replaces named globals such as Promise.
  const ctor = resolveBuiltIn({ kind: 'global', name: owner })?.desc.pure
    ? callExpression(identifier(injectImport('reflect/get', 'Reflect$get')), [realm, literal(owner)])
    : memberExpression(realm, identifier(owner));
  return memberFromKeyName(logicalExpression('||', ctor, objectExpression([])), key);
}

// Compare the value from the source lookup once, before evaluating call arguments.
function renderComparedStatic(meta, receiver, imported, call, { mintRef, keyEffect, optional, nativeStatic, injectImport }) {
  const source = hostSlotNode(receiver);
  const { type } = source;
  const captureReceiver = type !== 'Super' && type !== 'ThisExpression' && (!!keyEffect || !isReusableReceiver(source));
  if (captureReceiver && !mintRef) return null;
  let capture;
  if (meta.borrowedStatic) {
    capture = nativeStatic ? nativeStatic(meta.borrowedStatic, meta.key) : meta.borrowedStatic.capture?.(injectImport, !mintRef);
    if (!capture) return null;
  } else if (meta.selectedWriter?.initial && !meta.guardRealmReceiver && !receiverCarriesLiveOptional(source)
    && (type !== 'ThisExpression' || isThisReceiver(meta.inheritedFallbackOwner))) {
    capture = meta.selectedWriter.initial(injectImport, !mintRef);
  } else return null;
  const base = captureReceiver ? identifier(mintRef()) : receiver;
  const { original, beforeRead, current } = capture;
  const method = identifier(current ?? mintRef());
  const read = assignmentExpression('=', cloneNode(method), memberFromKeyName(cloneNode(base), meta.key));
  let usePure;
  if (!meta.borrowedStatic) {
    usePure = binaryExpression('===', read, original);
    if (meta.selectedWriter.flag) {
      usePure = logicalExpression('&&', usePure, unaryExpression('!', identifier(meta.selectedWriter.flag(injectImport))));
    }
  } else {
    // When the native is absent, a borrowed read on a function can use the ponyfill
    // even if its class explicitly stores undefined. A write to the builtin still wins.
    let missingBorrowed = binaryExpression('===', unaryExpression('typeof', cloneNode(base)), literal('function'));
    if (meta.selectedWriter?.flag) {
      missingBorrowed = logicalExpression('&&', unaryExpression('!', identifier(meta.selectedWriter.flag(injectImport))), missingBorrowed);
    }
    usePure = logicalExpression(
      '&&',
      binaryExpression('===', read, original),
      logicalExpression('||', binaryExpression('!==', cloneNode(method), voidZero()), missingBorrowed),
    );
  }
  const target = type === 'Super' ? { type: 'ThisExpression' } : cloneNode(base);
  const compared = conditionalExpression(usePure, cloneNode(imported), cloneNode(method));
  const selected = meta.ownStaticFallback ? conditionalExpression(
    unaryExpression('!', callExpression(identifier(injectImport('object/has-own', 'Object$hasOwn')), [cloneNode(base), literal(meta.key)])),
    compared,
    memberFromKeyName(cloneNode(base), meta.key),
  ) : compared;
  function embed(node) {
    return receiver.type === HOST_SLOT ? hostSlot(node) : node;
  }
  const effects = keyEffect ? observableSequenceElements([hostSlotNode(keyEffect)], null, { preserveSourceReads: true }) : [];
  const prefix = effects.map(embed);
  if (beforeRead) prefix.push(beforeRead);
  if (call && !optional && !call.optional) {
    if (captureReceiver) prefix.unshift(assignmentExpression('=', cloneNode(base), receiver));
    const value = sequenceExpression([...prefix, selected]);
    // A borrowed receiver can return a callable Proxy. Invoking it performs no Get on the function.
    if (meta.borrowedStatic) return { value: memberFromKeyName(memberFromKeyName(imported, 'call'), 'call'), leadingArgs: [value, target] };
    return { value: renderMethodCallMember(value, { args: call.arguments }), leadingArgs: [target] };
  }
  if (call) {
    prefix.push(
      assignmentExpression('=', cloneNode(method), selected),
      conditionalExpression(
        binaryExpression('==', cloneNode(method), literal(null)),
        cloneNode(method),
        bindMethodCall(imported, method, cloneNode(target)),
      ),
    );
  } else prefix.push(selected);
  const value = sequenceExpression(prefix);
  if (!optional) {
    return { value: captureReceiver ? sequenceExpression([assignmentExpression('=', cloneNode(base), receiver), value]) : value };
  }
  // Keep the receiver's optional link in the original chain so it also skips any continuation.
  const guarded = conditionalExpression(
    binaryExpression('==', cloneNode(base), literal(null)),
    voidZero(),
    objectExpression([objectProperty(identifier(meta.key), value)]),
  );
  const object = captureReceiver ? sequenceExpression([assignmentExpression('=', cloneNode(base), receiver), guarded]) : guarded;
  return { object, optional };
}

function missingStaticTest(key, owner, writer, injectImport, servesMissingOwner = false) {
  if (writer?.receiverWriter) return logicalExpression(
    '&&',
    missingStaticTest(key, cloneNode(owner), writer.receiverWriter, injectImport, servesMissingOwner),
    missingStaticTest(key, owner, writer.method, injectImport),
  );
  const unwritten = writer?.flag && unaryExpression('!', identifier(writer.flag(injectImport)));
  if (unwritten && !writer.receiverInitial && !writer.initial) return unwritten;
  if (writer?.callee) return binaryExpression('!==', identifier(writer.callee), identifier(writer.writer));
  const initial = writer?.receiverInitial ?? writer?.initial;
  const current = writer?.receiverInitial ? owner : memberFromKeyName(owner, key);
  if (!initial) return binaryExpression('===', current, voidZero());
  const { original, beforeRead } = initial(injectImport);
  const actual = writer?.classHeritage
    ? callExpression(identifier(injectImport('object/get-prototype-of', 'Object$getPrototypeOf')), [current]) : current;
  const matches = binaryExpression('===', actual, original);
  const present = writer?.receiverInitial && binaryExpression('!=', cloneNode(owner), literal(null));
  // An absent global can be served until its first store. Restoring undefined still reads undefined.
  const restored = present && servesMissingOwner ? logicalExpression('&&', present, matches) : matches;
  const matchesInitial = unwritten ? logicalExpression(writer.receiverInitial ? '||' : '&&', unwritten, restored) : restored;
  const selected = present && !servesMissingOwner ? logicalExpression('&&', present, matchesInitial) : matchesInitial;
  return beforeRead ? sequenceExpression([beforeRead, selected]) : selected;
}

// A destructured slot and typeof read through the realm even when its bare binding is absent.
export function renderRepeatedGlobalValue(name, writer, pure, injectImport, binding = null) {
  const realm = (!writer.flag || !binding) && identifier(injectImport('global-this', 'globalThis'));
  const test = missingStaticTest(name, realm, writer, injectImport);
  return conditionalExpression(test, pure, binding ?? memberFromKeyName(cloneNode(realm), name));
}

// Keep the first use served on targets missing the global. After a store the native
// arm reads the source binding, including a replacement whose value is undefined.
export function renderRepeatedGlobalRead(meta, path, adapter, resolvePure, injectImport, mintRef) {
  const { name } = meta;
  if (path.node.type !== 'Identifier') return null;
  const writer = adapter.repeatedGlobalWriter(name, path);
  if (!writer) return null;
  const parentPath = peelParenAndTSParentPath(path);
  const parent = parentPath?.node;
  const member = isMemberAccessNode(parent) && unwrapRuntimeExpr(parent.object) === path.node && parent;
  // A store through a host object must resolve the actual host, including an unbound window.
  if ((name === 'self' || name === 'window') && member && isMemberWriteHost(parentPath)) return null;
  const suppliesPattern = parent?.type === 'LogicalExpression'
    && (parent.operator !== '&&' || unwrapRuntimeExpr(parent.right) === path.node);
  const host = suppliesPattern ? peelParenAndTSParentPath(parentPath)?.node : parent;
  const pattern = host?.type === 'VariableDeclarator' ? host.id
    : (host?.right === path.node || host?.right === parent) && host.left;
  // A realm pattern can need a new static even on targets that already have its constructor.
  const servedPattern = (name === 'self' || name === 'window') && pattern?.type === 'ObjectPattern'
    && pattern.properties.some(prop => {
      const object = foldedPropertyKeyName(prop);
      if (!isKnownGlobalName(object)) return false;
      if (resolvePure({ kind: 'global', name: object }, path)) return true;
      const inner = patternSlotTarget(prop.value);
      return inner?.type === 'ObjectPattern' && inner.properties.some(slot => {
        const key = foldedPropertyKeyName(slot);
        return key && resolvePure({ kind: 'property', object, key, placement: 'static' }, path);
      });
    });
  const realm = name === 'self' || name === 'window' && (servedPattern || member && isKnownGlobalName(resolveKey({
    node: member.property,
    computed: member.computed,
    scope: path.scope,
    path,
    adapter,
    keepsKeyNode: true,
  })));
  const initial = realm && resolvePure({ kind: 'global', name: 'globalThis' }, path) || resolvePure(meta, path);
  if (!initial && !servedPattern) return null;
  const pure = identifier(initial ? injectImport(initial.entry, initial.hintName) : injectImport('global-this', 'globalThis'));
  const value = renderRepeatedGlobalValue(name, writer, pure, injectImport, parent?.operator === 'typeof' ? null : identifier(name));
  if (!servedPattern || pattern.properties.some(isRestProperty)) return value;
  // A restored realm needs the same property polyfills. Capture a replacement's getter once.
  const current = identifier(mintRef());
  const restored = binaryExpression('===', assignmentExpression('=', cloneNode(current), value.alternate), cloneNode(pure));
  return conditionalExpression(logicalExpression('||', value.test, restored), pure, current);
}

function inheritedStaticTest(meta, owner, injectImport) {
  function test() { return missingStaticTest(meta.key, cloneNode(owner), meta.selectedWriter, injectImport); }
  if (!meta.ownStaticFallback) return test();
  const hasOwn = identifier(injectImport('object/has-own', 'Object$hasOwn'));
  const inherited = unaryExpression('!', callExpression(hasOwn, [cloneNode(owner), literal(meta.key)]));
  return meta.selectedWriter ? logicalExpression('&&', inherited, test()) : inherited;
}

// A possible write keeps the source slot and its optional call. A borrowed method selects
// its implementation from the actual receiver; extracting a method leaves it unbound.
export function renderInheritedFallbackReceiver(meta, receiver, imported, invoked, options = {}) {
  if (meta.selectedWriter?.constructorPure) imported = memberFromKeyName(imported, meta.key);
  const compared = renderComparedStatic(meta, receiver, imported, invoked, options);
  if (compared) return compared;
  const { mintRef, keyEffect, optional, injectImport } = options;
  if (hostSlotNode(receiver).type === 'Super') {
    // Super itself performs the Get with the live this. Capture its result before arguments, and
    // leave nulls and non-callables in the native call position for optionality and error timing.
    const native = memberFromKeyName(receiver, meta.key);
    // An observed store selects the source's super Get on the written branch.
    let value = meta.selectedWriter
      ? conditionalExpression(missingStaticTest(meta.key, receiver, meta.selectedWriter, injectImport), imported, native)
      : imported;
    if (invoked) {
      const method = identifier(mintRef());
      const callable = binaryExpression('===', unaryExpression('typeof', cloneNode(method)), literal('function'));
      value = sequenceExpression([
        assignmentExpression('=', cloneNode(method), value),
        conditionalExpression(callable, bindMethodCall(cloneNode(imported), cloneNode(method), { type: 'ThisExpression' }), method),
      ]);
    }
    return { value: keyEffect ? sequenceExpression([keyEffect, value]) : value };
  }
  // A qualified receiver can run a getter. Even a name can change while the source key runs.
  const source = hostSlotNode(receiver);
  const capture = keyEffect || !isReusableReceiver(source)
    || mintRef && optional
    || mintRef && source.type === 'Identifier' && source.name === meta.object
    && (meta.selectedWriter?.receiverInitial || meta.selectedWriter?.receiverWriter);
  const base = capture ? identifier(mintRef()) : receiver;
  const borrowed = isThisReceiver(hostSlotNode(receiver)) && !isThisReceiver(meta.inheritedFallbackOwner);
  const owner = borrowed ? identifier(meta.inheritedFallbackOwner.name) : base;
  const missing = inheritedStaticTest(meta, owner, injectImport);
  const expected = borrowed ? cloneNode(owner)
    : meta.guardRealmReceiver ? identifier(injectImport('global-this', 'globalThis')) : null;
  const test = expected ? logicalExpression('&&', binaryExpression('===', cloneNode(base), expected), missing) : missing;
  const method = invoked && staticMethodUsesReceiver(meta.object, meta.key) ? renderBoundRawBranch(imported, cloneNode(base)) : imported;
  const selected = conditionalExpression(test, objectExpression([objectProperty(identifier(meta.key), method)]), cloneNode(base));
  if (!capture) return { object: selected, optional };
  function embed(node) { return receiver.type === HOST_SLOT ? hostSlot(node) : node; }
  const effects = keyEffect ? observableSequenceElements([hostSlotNode(keyEffect)], null, { preserveSourceReads: true }) : [];
  const live = sequenceExpression([...effects.map(embed), selected]);
  function select(value) {
    return sequenceExpression([
      assignmentExpression('=', cloneNode(base), value),
      optional ? conditionalExpression(binaryExpression('==', cloneNode(base), literal(null)), cloneNode(base), live) : live,
    ]);
  }
  // Split at the last live ?. in a qualified constructor. Its receiver includes all earlier
  // short circuits. Only that guard may skip a required lookup on an absent constructor.
  if (receiverCarriesLiveOptional(source)) {
    const members = [];
    for (let member = unwrapRuntimeExpr(source); isMemberAccessNode(member); member = unwrapRuntimeExpr(member.object)) {
      members.push(member);
      if (!member.optional) continue;
      const prefix = member.object;
      const check = embed(prefix);
      const sealed = receiver.type !== HOST_SLOT && prefix.type !== 'ChainExpression' && receiverCarriesLiveOptional(prefix)
        ? chainExpression(check) : check;
      const value = members.reduceRight((object, link) => {
        const raw = memberExpression(object, embed(link.property), { computed: link.computed });
        const hop = link === member && meta.realmHop;
        if (!hop) return raw;
        const pure = identifier(injectImport(hop.entry, hop.hintName));
        const served = hop.writer
          ? renderRepeatedGlobalValue(hop.name, hop.writer, pure, injectImport, memberFromKeyName(object, hop.name)) : pure;
        const keyReads = link.computed && observableSequenceElements([link.property], null, { preserveSourceReads: true });
        return keyReads?.length ? sequenceExpression([...keyReads.map(embed), served]) : served;
      }, cloneNode(base));
      const absent = binaryExpression('==', assignmentExpression('=', cloneNode(base), sealed), literal(null));
      return { object: conditionalExpression(absent, voidZero(), select(value)), optional: true };
    }
  }
  return { object: select(receiver), optional };
}

const primitiveWrappers = Object.entries(PRIMITIVE_WRAPPERS);
const primitiveWritesByKey = new WeakMap();

// A generic entry can dispatch on every written primitive prototype. A typed entry serves only its own.
export function primitiveMethodWrites(entry, key, adapter) {
  const writes = adapter?.mutatedStatics;
  if (!writes?.size) return null;
  key ??= pureInstanceMethod(entry);
  if (!key) return null;
  // Both hosts publish the completed mutation set before rendering, including merged pre/post sets.
  let byKey = primitiveWritesByKey.get(writes);
  if (!byKey) primitiveWritesByKey.set(writes, byKey = new Map());
  let owners = byKey.get(key);
  if (!owners) {
    owners = primitiveWrappers.filter(([, ctor]) => writes.has(mutatedStaticKey(`${ ctor }.prototype`, key))
      && implementsPrototypeMethod(ctor, key, 'dispatched') && Object.hasOwn(knownBuiltInReturnTypes.instanceMethods[ctor] ?? {}, key));
    byKey.set(key, owners);
  }
  return !owners.length || entry.startsWith('instance/') ? owners : owners.filter(([type]) => entry.startsWith(`${ type }/`));
}

// Only our unchanged functions may share a hoisted declaration. Sibling plugins can rewrite them before flush.
export const primitiveLookupShapes = new WeakMap();
export function primitiveLookupShape(node) {
  const { leadingComments, trailingComments, innerComments, ...shape } = node;
  // Babel 7 attaches empty comment lists when replacing a node. Authored comments stay at their use.
  return leadingComments?.length || trailingComments?.length || innerComments?.length ? null : JSON.stringify(shape);
}
export function markPrimitiveLookup(node) {
  primitiveLookupShapes.set(node, primitiveLookupShape(node));
  return node;
}

// Select the dispatcher at the source read, including extraction and conditional writes.
// Its boxed branch distinguishes the original primitive method (even a broken native) from a replacement.
export function renderInstanceLookup(entry, hint, path, adapter, injectImport, key, localName, prototypeWriter) {
  if (prototypeWriter) {
    const receiver = identifier('receiver');
    const lookup = renderInstanceLookup(entry, hint, path, adapter, injectImport, key, localName);
    const test = identifier(prototypeWriter.flag(injectImport));
    const native = renderNativeGet(cloneNode(receiver), literal(key));
    return returningFunction([receiver], conditionalExpression(test, native, callExpression(lookup, [cloneNode(receiver)])));
  }
  const helper = identifier(localName ?? injectImport(entry, hint));
  const owners = primitiveMethodWrites(entry, key, adapter);
  if (!owners?.length) return helper;
  key ??= pureInstanceMethod(entry);
  const captures = new Set([helper.name, 'Object', 'globalThis', ...owners.map(([, ctor]) => ctor)]);
  function imported(subpath, name) {
    const local = injectImport(subpath, name);
    captures.add(local);
    return identifier(local);
  }
  const readSite = { node: path.node, path };
  function bound(name) {
    return adapter.hasBinding({ name, path, scope: path.scope });
  }
  function objectStatic(property, subpath, canUseLiteral = true) {
    const meta = { kind: 'property', object: 'Object', key: property, placement: 'static' };
    const replaced = adapter.isMutatedStaticSlot('globalThis', 'Object');
    // Argument filters belong to the generated static call. Only mutation ordering uses the source read.
    if (!replaced && adapter.served(meta, null, readSite)?.substituted) {
      return imported(subpath, `Object$${ property }`);
    }
    if (adapter.isMutatedStatic('Object', property, readSite)) return null;
    let owner = identifier('Object');
    if (replaced || bound('Object')) {
      const realm = { kind: 'global', name: 'globalThis' };
      const root = identifier('globalThis');
      const visible = !replaced && !bound('globalThis') && !adapter.isMutatedStaticSlot('globalThis', 'globalThis');
      const damaged = adapter.isMutatedStatic('Object.prototype', 'constructor', readSite);
      const realmImport = !replaced && (visible || damaged) && adapter.served(realm, path)?.substituted;
      // A free realm name can still be absent on a legacy target.
      const accessor = damaged && !realmImport && !replaced && adapter.programObjectAccessor?.(path);
      if (canUseLiteral && damaged && !realmImport && !accessor) return null;
      const intrinsic = accessor ? callExpression(identifier(accessor.declare()), []) : intrinsicObjectConstructor();
      if (visible && !realmImport) {
        owner = conditionalExpression(
          binaryExpression('===', unaryExpression('typeof', cloneNode(root)), literal('undefined')),
          intrinsic,
          memberExpression(root, owner),
        );
      } else if (damaged && realmImport) owner = memberExpression(imported('global-this', 'globalThis'), owner);
      else owner = intrinsic;
    }
    return memberExpression(owner, identifier(property));
  }
  // An existing import can have any local name, including one of the dispatcher's preferred parameters.
  function parameter(name) {
    while (name === helper.name || bound(name)) name += '$';
    return identifier(name);
  }
  const proto = parameter('proto');
  const value = parameter('value');
  const method = parameter('method');
  let body;
  for (const [primitive, ctor] of owners) {
    if (!adapter.isMutatedStatic(`${ ctor }.prototype`, key, readSite)) continue;
    const sample = ['', 0, false].find(item => typeof item === primitive);
    let prototype = memberExpression(identifier(ctor), identifier('prototype'));
    let matchesPrototype = binaryExpression('===', value, cloneNode(proto));
    if (sample !== undefined && (bound(ctor) || adapter.isMutatedStaticSlot('globalThis', ctor))) {
      const valueNode = literal(sample);
      const intactConstructor = !adapter.isMutatedStatic(`${ ctor }.prototype`, 'constructor', readSite);
      const getPrototypeOf = objectStatic('getPrototypeOf', 'object/get-prototype-of', intactConstructor);
      if (getPrototypeOf) {
        // An ES5 native accepts objects only. Box with the same intrinsic Object used to read it.
        const argument = getPrototypeOf.type === 'MemberExpression'
          ? callExpression(cloneNode(getPrototypeOf.object), [valueNode]) : valueNode;
        prototype = callExpression(getPrototypeOf, [argument]);
      } else if (intactConstructor) {
        prototype = memberExpression(memberExpression(valueNode, identifier('constructor')), identifier('prototype'));
      } else if (['valueOf', 'isPrototypeOf'].some(name => adapter.isMutatedStatic('Object.prototype', name, readSite))) {
        if (adapter.isMutatedStatic('Object.prototype', '__proto__', readSite)) continue;
        prototype = logicalExpression('||', memberExpression(valueNode, identifier('__proto__')), objectExpression([]));
      } else {
        // A boxed sample inherits the same method. Its own prototype is also a possible source receiver.
        function objectMethod(name, args) {
          return callExpression(memberExpression(memberExpression(objectExpression([]), identifier(name)), identifier('call')), args);
        }
        prototype = objectMethod('valueOf', [valueNode]);
        matchesPrototype = objectMethod('isPrototypeOf', [value, cloneNode(proto)]);
      }
    }
    const matches = logicalExpression(
      '||',
      binaryExpression('===', unaryExpression('typeof', value), literal(primitive)),
      matchesPrototype,
    );
    const hasMethod = binaryExpression('in', assignmentExpression('=', method, literal(key)), cloneNode(proto));
    const present = logicalExpression('&&', matches, hasMethod);
    // Read an accessor once with its primitive receiver. Dispatch on that value without re-entering it.
    const read = memberExpression(value, cloneNode(method), { computed: true });
    function boxMethod() {
      const create = objectStatic('create', 'object/create');
      // Only the captured own method and its prototype chain are observable to the dispatcher.
      const descriptor = objectExpression([objectProperty(identifier('value'), method)]);
      let boxed;
      if (create) boxed = callExpression(create, [proto, objectExpression([objectProperty(literal(key), descriptor)])]);
      else {
        const customProto = adapter.isMutatedStatic('Object.prototype', '__proto__', readSite);
        const holderProto = memberExpression(cloneNode(value), identifier('prototype'));
        boxed = objectExpression([
          objectProperty(identifier('__proto__'), customProto ? cloneNode(holderProto) : proto),
          objectProperty(literal(key), method),
        ]);
        if (customProto) {
          // Old WebKit invokes a replaced __proto__ setter inside a literal. Install the private getter on a fresh instance.
          const getter = returningFunction([], cloneNode(method));
          const initialize = memberExpression(cloneNode(proto), identifier('call'));
          const holder = returningFunction([], callExpression(initialize, [{ type: 'ThisExpression' }, literal(key), getter]));
          const define = assignmentExpression(
            '=',
            cloneNode(proto),
            memberExpression(objectExpression([]), identifier('__defineGetter__')),
          );
          const available = binaryExpression('===', unaryExpression('typeof', define), literal('function'));
          boxed = sequenceExpression([
            assignmentExpression('=', cloneNode(value), holder),
            assignmentExpression('=', holderProto, cloneNode(proto)),
            conditionalExpression(available, { type: 'NewExpression', callee: cloneNode(value), arguments: [] }, boxed),
          ]);
        }
      }
      return boxed;
    }
    body = sequenceExpression([
      assignmentExpression('=', cloneNode(proto), prototype),
      conditionalExpression(
        present,
        logicalExpression('&&', assignmentExpression('=', method, read), callExpression(helper, [boxMethod()])),
        body ?? callExpression(helper, [value]),
      ),
    ]);
  }
  if (!body) return helper;
  const lookup = returningFunction([value, method, proto], body);
  // A reused source import or shadowed global can belong to a local scope.
  if (path.scope?.block?.type === 'Program' || path.scope?.path?.node?.type === 'Program'
    || ![...captures].some(bound)) return markPrimitiveLookup(lookup);
  return lookup;
}

// The served read is the condition; only the source fallback writes the native target.
// Receiver and computed key run before dispatch, once, and a failed lookup reuses the
// captured receiver with the proven key. The live target wrappers and RHS move unchanged.
// Bindings install receiver/property in that target before inserting the expression.
export function renderLogicalSlotPatch({ host, operator, receiverMemo, pure, key, computed, keyNode, path, adapter }, {
  injectImport,
  cloneReceiver,
  mintRef,
  embed = node => node,
}) {
  const helper = renderInstanceLookup(pure.entry, pure.hintName, path, adapter, injectImport, key);
  const memo = renderReceiverMemo(receiverMemo, {
    mintRef,
    embed: (node, role) => embed(role === 'receiver' ? cloneReceiver(node) : node),
  });
  const read = computed ? sequenceExpression([memo.firstRead, embed(keyNode), memo.makeBase()]) : memo.firstRead;
  return {
    receiver: memo.makeBase(),
    property: computed ? literal(key) : embed(keyNode),
    expression: logicalExpression(operator, callExpression(helper, [read]), assignmentExpression('=', embed(host.left), embed(host.right))),
  };
}

// A selected extraction receiver has one root (source or pure binding) followed by named keys.
// Source embedding and import allocation belong to the binding; neither chooses a different read.
// A borrowed flat assignment reads its live right slot after pending child replacements.
export function renderNestedExtractionReceiver({ node, pure, keys, liveReceiver }, { embed, importPure }) {
  return keys.reduce(memberFromKeyName, pure ? importPure(pure) : embed(liveReceiver ? unwrapRuntimeExpr(liveReceiver.right) : node));
}

// Render the decided declaration read and its live default before the method dispatch.
// A pending root may have been replaced by its own claim; refreshing that slot preserves
// the chosen pattern hops. The optional product records whether this reads a source
// receiver or a substituted pure base. Prefix children remain live through host embedding;
// the default guard's binding wrapper only attaches native source/comment ownership.
export function renderNestedDeclarationReceiver(plan, {
  embed,
  importPure,
  mintRef,
  liveReceiver = null,
  capturedReceiver = null,
  defaultGuard = renderInstanceDefaultGuard,
  product = null,
}) {
  const live = plan.refresh && (capturedReceiver ?? liveReceiver?.());
  if (product) product.sourceReceiver = !!(live && live !== plan.refresh.source) || !plan.pure;
  let node = live && live !== plan.refresh.source
    ? plan.refresh.keys.reduce(memberFromKeyName, embed(live))
    : renderNestedExtractionReceiver(plan, { embed, importPure });
  if (plan.prefix?.length) node = sequenceExpression([...plan.prefix.map(part => embed(part, 'prefix')), node]);
  if (plan.slotDefault) {
    const ref = mintRef();
    node = defaultGuard({
      assignedRef: ref,
      call: node,
      defaultValue: embed(plan.defaultSlot?.right ?? plan.slotDefault),
      defaultPattern: plan.defaultSlot,
      reread: cloneNode(ref),
    });
  }
  return node;
}

// One ordinary method invocation, after entry selection and any enclosing guard. The first
// receiver owns its source prefix; harvested effects outside it precede that read, and key
// effects follow it. Only a stable tail can be read again for lookup / this. A capture with
// no intervening key lives in the lookup argument; otherwise it precedes the key effects.
// `prepared` means an upstream lookup already owns the receiver capture (identity / symbol
// branches); `methodGuarded` means that enclosing code has already excluded a nullish method.
// This query never clones, imports, allocates refs or marks claims. Its source
// slots and ctx belong to this synchronous question; apply must retain the read's frame and
// register a newly allocated ref before asking any subsequent scope question about it.
export function planMethodCall({
  receiver,
  sourceReceiver = receiver,
  sideEffects = [],
  receiverEffectCount = 0,
  prepared = false,
  methodGuarded = false,
  args = [],
  optional = false,
  callPath = null,
  ctx = null,
}) {
  const effects = sideEffects ?? [];
  const keyEffects = effects.slice(receiverEffectCount);
  const memo = !prepared && planReceiverMemo(receiver, { interveningEffects: keyEffects.length > 0, ctx });
  const tail = memo ? memo.receiver : receiver;
  const reusable = !memo?.capture;
  let firstReadEffects = !prepared && reusable && keyEffects.length
    ? observableSequenceElements([receiver], ctx, { preserveSourceReads: true }) : [];
  // A wrapped first read owns its prefix and type comments as one source expression.
  if (firstReadEffects.length && unwrapRuntimeExpr(receiver) !== receiver) firstReadEffects = [receiver];
  return {
    firstReceiver: receiver,
    receiver: tail,
    lookupReceiver: reusable && keyEffects.length ? tail : receiver,
    capture: reusable ? null : keyEffects.length ? 'before-key' : 'lookup',
    prefixEffects: classifyReceiverSE(sourceReceiver, false, effects) === 'peel' ? []
      : effects.slice(0, receiverEffectCount).filter(effect => !subtreeContainsNode(sourceReceiver, effect)),
    firstReadEffects,
    keyEffects,
    args,
    optional,
    continues: optional && callResultIsChainBase(callPath),
    methodGuarded,
    ctx,
  };
}

// The optional method's receiver is tested either at its value, at an earlier live
// link, or only by the method read itself. Sealed links keep their native throw.
// Ask after applying any proven receiver substitution, before allocating its capture.
// A stable tail needs no capture, but its prefix still runs in the first receiver read.
// Key effects can invalidate an otherwise adjacent reread; super reads its home object
// but invokes on this and can never be captured as a value. An adjacent optional result
// can carry a served method's optional invocation; raw lookups keep their own guard.
// These are source-local facts: no imports, refs, claims or tree changes on a query.
// The host retains the source slots and applies this answer synchronously in their frame.
export function planOptionalMethodCall({ callee, receiver = callee.object, call = null, continuation = null, ctx = null }) {
  const interveningEffects = !!callee.computed && mayHaveSideEffects(callee.property, ctx);
  const memo = planReceiverMemo(receiver, { interveningEffects, ctx });
  const superReceiver = unwrapRuntimeExpr(memo.receiver)?.type === 'Super';
  const key = isThisReceiver(callee.object) && memberKeyName(callee);
  const staticMethod = key && ctx?.adapter?.resolveClassStaticHost?.(ctx.path, key);
  return {
    ...memo,
    borrowedMethod: staticMethod?.borrowedStatic ? staticMethod : null,
    receiverGuard: optionalCallReceiverGuard(callee),
    capture: !superReceiver && memo.capture,
    superReceiver,
    interveningEffects,
    compactMethod: !!call?.optional && isMemberAccessNode(continuation) && !!continuation.optional
      && unwrapRuntimeExpr(continuation.object) === call,
  };
}

// A missing method must reject the CALL after its arguments, not the preceding `.call` read.
// Zero boxes without throwing and has no call method; falsy non-callables reject at the same point.
// Optional calls retain the nullish short-circuit. Quiet arguments need no timing repair.
function renderMethodCallMember(method, { optional = false, methodGuarded = false, args = [], ctx = null } = {}) {
  let base = method;
  if (!optional && !methodGuarded && args.length) {
    let quietNames;
    const readCtx = { ...ctx, readIdentifier(node) {
      if (callArgumentMayBeObserved(node, ctx)) return true;
      (quietNames ??= []).push(node.name);
      return false;
    } };
    let guarded = false;
    for (const argument of args) if (callArgumentMayBeObserved(hostSlotNode(argument), readCtx)) guarded = true;
    if (guarded) {
      base = logicalExpression('||', method, literal(0));
      // The final tree knows its imports. Keep the local reads already proved quiet in this call.
      base.extra = { corejsMethodCallGuard: quietNames ?? [] };
    }
  }
  return markRenderedMethodCallMember(memberExpression(base, identifier('call'), { optional }));
}

// Apply one call decision, including its first receiver, capture, key effects and invocation.
// `lookup` is an already prepared method value; otherwise `helper` reads the chosen receiver.
// A sealed lookup may carry its enclosing guard in `lookupGuard`, without guarding the arguments.
// Host hooks only embed source slots, allocate/register refs and register the generated write.
// `embed` roles distinguish a moved capture from repeated receiver reads, effects and arguments:
// Babel must not retire a source write merely because its first receiver moves into a memo.
// All slots are read at apply time; nested claims stay live. `chain` seals a callee-optional
// invocation only where the host has no continuing chain around it.
export function renderMethodCall(plan, {
  helper,
  lookup = null,
  lookupGuard = null,
  chain = true,
  leadingEffects = [],
  mintRef,
  embed = node => node,
  recordCapture = node => node,
}) {
  // A stable whole receiver under the lookup guard needs no duplicate pre-key read.
  // A prefixed first read still owns work that its stable tail does not perform.
  const firstReadEffects = lookupGuard && plan.firstReceiver === plan.receiver ? [] : plan.firstReadEffects;
  const effects = [...leadingEffects ?? [], ...plan.prefixEffects, ...firstReadEffects].map(node => embed(node, 'effect'));
  let receiver;
  if (lookup) {
    receiver = embed(plan.receiver, 'receiver');
  } else {
    let lookupArg;
    if (plan.capture) {
      const ref = mintRef();
      receiver = identifier(ref);
      const capture = recordCapture(assignmentExpression('=', identifier(ref), embed(plan.firstReceiver, 'capture')));
      if (plan.capture === 'lookup') lookupArg = capture;
      else {
        effects.push(capture);
        lookupArg = identifier(ref);
      }
    } else {
      const repeated = firstReadEffects.length
        && (firstReadEffects.includes(plan.lookupReceiver) || firstReadEffects.includes(plan.firstReceiver));
      lookupArg = embed(plan.lookupReceiver, repeated ? 'receiver' : 'lookup');
      receiver = embed(plan.receiver, 'receiver');
    }
    lookup = callExpression(helper, [lookupArg]);
  }
  effects.push(...plan.keyEffects.map(node => embed(node, 'effect')));
  if (lookupGuard) {
    lookup = renderShortCircuitGuard(lookupGuard, effects.length ? sequenceExpression([...effects, lookup]) : lookup);
    effects.length = 0;
  }
  // Keep an optional call connected to its source continuation after lifting key effects.
  if (plan.continues && effects.length) {
    lookup = sequenceExpression([...effects, lookup]);
    effects.length = 0;
  }
  const args = [receiver, ...plan.args.map(node => embed(node, 'argument'))];
  const call = callExpression(renderMethodCallMember(lookup, plan), args);
  const result = plan.optional && chain ? chainExpression(call) : call;
  return effects.length ? sequenceExpression([...effects, result]) : result;
}

// Apply a symbol-root decision without losing source effect identities in the
// existing harvest. Only newly embedded slots are cloned by the host; nested
// claims in the kept receiver remain available to its native traversal.
export function renderSymbolReceiverRoot(plan, { injectImport, embed = node => node }) {
  const root = plan.pure ? identifier(injectImport(plan.pure.entry, plan.pure.hintName)) : embed(plan.receiver);
  return {
    receiver: plan.receiverEffects.length
      ? sequenceExpression([...plan.receiverEffects.map(embed), root]) : root,
    sideEffects: plan.prefixEffects.length
      ? [...plan.prefixEffects.map(embed), ...plan.sideEffects] : plan.sideEffects,
    receiverEffectCount: plan.receiverEffectCount,
    optional: plan.optional,
  };
}

// Apply an effect-order decision. A native preparation may already supply the
// receiver memo; otherwise the shared capture renderer allocates it here. Effects
// outside the captured source precede it, and key effects always follow that read.
export function renderReceiverEffects(plan, { memo = null, ...hooks } = {}) {
  const embed = hooks.embed ?? (node => node);
  if (!plan.ordered && !plan.capture) {
    return {
      receiver: embed(plan.receiver, 'receiver'),
      effects: plan.effects?.map(node => embed(node, 'effect')),
    };
  }
  memo ??= renderReceiverMemo(plan, hooks);
  const { prefix, tail } = peelNestedSequenceExpressions(hostSlotNode(memo.firstRead));
  const firstRead = prefix.length ? [...prefix, tail].map(node => embed(node, 'effect')) : [memo.firstRead];
  return {
    receiver: memo.makeBase(),
    effects: [
      ...plan.prefixEffects.map(node => embed(node, 'effect')),
      ...firstRead,
      ...plan.keyEffects.map(node => embed(node, 'effect')),
    ],
  };
}

// The first receiver read owns its prefix and optional capture; later reads use only
// the captured value or the proven stable tail. The host registers a capture before
// any subsequent scope query; embedding gives repeated base reads distinct identities.
export function renderReceiverMemo({ firstReceiver, receiver = firstReceiver, capture }, {
  mintRef,
  embed = node => node,
  recordCapture = node => node,
}) {
  const name = capture ? mintRef() : null;
  const firstRead = name
    ? recordCapture(assignmentExpression('=', identifier(name), embed(firstReceiver, 'capture')))
    : embed(firstReceiver, 'lookup');
  return {
    firstRead,
    makeBase: () => embed(name ? identifier(name) : receiver, 'receiver'),
  };
}

// Decide the first and repeated reads of a prepared receiver. Only its sequence tail
// is repeated; the prefix remains in the first read even when no capture is needed.
// This query retains source identity and never allocates refs or changes the tree.
export function planReceiverMemo(receiver, { interveningEffects = false, directCallee = false, ctx = null } = {}) {
  const { prefix, tail } = peelNestedSequenceExpressions(receiver);
  const value = prefix.length ? tail : receiver;
  return { firstReceiver: receiver, receiver: value, capture: !isReusableReceiver(value, { interveningEffects, directCallee, ctx }) };
}

// In a parenthesized lookup the key is guarded, but the helper still consumes the
// missing value and throws. An open lookup leaves its guard to the enclosing chain.
export function renderMethodLookup(helper, receiver, keyEffects, sealedTest = null) {
  if (sealedTest) {
    const value = keyEffects?.length ? sequenceExpression([...keyEffects, receiver]) : receiver;
    return callExpression(helper, [renderShortCircuitGuard(sealedTest, value)]);
  }
  const lookup = callExpression(helper, [receiver]);
  return keyEffects?.length ? sequenceExpression([...keyEffects, lookup]) : lookup;
}

// Split an optional method invocation into ordered null checks and its live continuation.
// A served lookup folds an untested receiver capture into its argument; a raw lookup keeps
// the capture ahead of the member read, including that read's own optional receiver guard.
// An adjacent optional result can carry a served method's guard without a method memo.
// `guard` is an already rendered receiver guard (for navigation); `checks` are earlier links.
// Hooks only clone source slots, allocate/register refs and retain host provenance. Arguments
// are read here, after child rewrites, and the returned call uses the ordinary call canon.
export function renderOptionalMethodCall(plan, {
  callee,
  args,
  helper = null,
  staticCallable = null,
  guard = null,
  checks = [],
  mintRef,
  embed = node => node,
  recordCapture = node => node,
  recordLookup = node => node,
}) {
  const memo = !guard && renderReceiverMemo(plan, {
    mintRef: () => mintRef('receiver'),
    embed,
    recordCapture: node => recordCapture(node, 'receiver'),
  });
  const receiver = guard ? () => embed(guard.receiver, 'receiver')
    : plan.superReceiver ? () => ({ type: 'ThisExpression' }) : memo.makeBase;
  const firstRead = memo?.firstRead;
  const testsReceiver = !!helper && plan.receiverGuard === 'value';
  // Keep a computed key's first receiver in the lookup itself. Reparse can then
  // recover its type from the capture even when the native method stays untouched.
  const separateCapture = !helper && !guard && plan.capture && !plan.interveningEffects;
  let lookup = helper
    ? callExpression(helper, [guard || testsReceiver ? receiver() : firstRead])
    : memberExpression(
      guard || separateCapture ? receiver() : firstRead,
      embed(callee.property, 'key'),
      { computed: callee.computed, optional: !guard && !!callee.optional },
    );
  if (!helper && !guard && callee.optional) lookup = chainExpression(lookup);
  lookup = recordLookup(lookup);
  const disjuncts = [...checks, ...guard ? guard.checks : testsReceiver ? [firstRead] : []];
  const compact = !!helper && plan.compactMethod;
  let methodCheck = null;
  if (!compact) {
    const methodName = mintRef('method');
    methodCheck = recordCapture(assignmentExpression('=', identifier(methodName), lookup), 'method');
    if (separateCapture) methodCheck = sequenceExpression([firstRead, methodCheck]);
    disjuncts.push(methodCheck);
    lookup = embed(identifier(methodName), 'method');
  }
  const callable = !compact && plan.borrowedMethod && staticCallable?.(plan.borrowedMethod);
  const callArgs = args.map(node => embed(node, 'argument'));
  const call = callable ? callExpression(memberFromKeyName(memberFromKeyName(callable, 'call'), 'call'), [
    lookup,
    receiver(),
    ...callArgs,
  ]) : renderMethodCall(planMethodCall({
    receiver: receiver(),
    prepared: true,
    methodGuarded: !compact,
    optional: compact,
    args: callArgs,
  }), { lookup });
  return { disjuncts, receiver: call, methodCheck };
}

// After claims settle, remove guards whose observable arguments became plain values.
export function settleMethodCallGuard(call, ctx) {
  const member = unwrapRuntimeExpr(call.callee);
  const guard = member?.object;
  if (!guard?.extra?.corejsMethodCallGuard || member.computed || member.property?.name !== 'call') return;
  const readCtx = { ...ctx, readIdentifier: node => !guard.extra.corejsMethodCallGuard.includes(node.name)
    && callArgumentMayBeObserved(node, ctx) };
  if (call.arguments.slice(1).every(argument => !callArgumentMayBeObserved(argument, readCtx))) {
    member.object = guard.left;
  }
}

// a sequence of ONE is that one expression, and building the node anyway leaves a pair of printer
// parens the next pass reparses away - a transform that is not a fixed point over its own output.
// The vocabulary answers it here so no render has to remember: every caller splicing a list it
// cannot count ahead of time (a guard wrapping the writes a prop produced, a prefix lift keeping
// only what is observable) gets the same shape whether the list held one member or several
export function sequenceExpression(expressions) {
  return expressions.length === 1 ? expressions[0] : { type: 'SequenceExpression', expressions };
}

export function variableDeclaration(kind, declarations) {
  return { type: 'VariableDeclaration', kind, declarations };
}

export function variableDeclarator(id, init = null) {
  return { type: 'VariableDeclarator', id, init };
}

export function arrowFunctionExpression(params, body) {
  return { type: 'ArrowFunctionExpression', params, body, generator: false, async: false, expression: body.type !== 'BlockStatement' };
}

// A lexical activation for memos in a parameter expression, field initializer or caller.
// Supplied values evaluate in the outer scope, preserving source await/yield and lexical reads.
// Every ref belongs to this evaluation; names without an argument keep their local var slot.
export function renderMemoActivation(expression, names, args = []) {
  const declarations = names.slice(args.length).map(name => markGeneratedMemoDeclarator(variableDeclarator(identifier(name))));
  return callExpression(arrowFunctionExpression(
    names.slice(0, args.length).map(identifier),
    blockStatement([
      ...declarations.length ? [variableDeclaration('var', declarations)] : [],
      { type: 'ReturnStatement', argument: expression },
    ]),
  ), args);
}

export function binaryExpression(operator, left, right) {
  return { type: 'BinaryExpression', operator, left, right };
}

export function logicalExpression(operator, left, right) {
  return { type: 'LogicalExpression', operator, left, right };
}

export function conditionalExpression(test, consequent, alternate) {
  return { type: 'ConditionalExpression', test, consequent, alternate };
}

export function unaryExpression(operator, argument) {
  return { type: 'UnaryExpression', operator, argument, prefix: true };
}

export function chainExpression(expression) {
  return { type: 'ChainExpression', expression };
}

export function voidZero() {
  return unaryExpression('void', literal(0));
}

export function assignmentExpression(operator, left, right) {
  return { type: 'AssignmentExpression', operator, left, right };
}

export function objectExpression(properties) {
  return { type: 'ObjectExpression', properties };
}

// `elements` may hold null for a hole
export function arrayExpression(elements) {
  return { type: 'ArrayExpression', elements };
}

export function assignmentPattern(left, right) {
  return { type: 'AssignmentPattern', left, right };
}

// Capture a pattern parameter once and let the ordinary declaration renderer serve its reads.
// An array keeps one native iterator; splitting it into per-position reads would repeat iteration.
// A sloppy function can need a trailing default to preserve its observable unmapped arguments.
export function renderParameterInstanceCapture(plan, { receiverName, unusedName, injectImport, embed = node => node }) {
  const { pattern } = plan;
  let head = identifier(receiverName);
  // The original pattern still types its moved leaves. Give the parameter its own
  // annotation for TypeScript metadata without sharing a mutable AST node.
  if (pattern.typeAnnotation || pattern.optional) {
    head = embed({ ...head, typeAnnotation: pattern.typeAnnotation && cloneNode(pattern.typeAnnotation), optional: pattern.optional });
  }
  return {
    // Binding adapters replace only these keys, retaining source property identities.
    keys: [...plan.keys].filter(([prop]) => prop.node.computed).map(([prop, key]) => ({ path: prop.get('key'), node: literal(key) })),
    head: plan.root.type === 'AssignmentPattern' ? assignmentPattern(head, embed(plan.root.right)) : head,
    padding: plan.paddingRequired ? assignmentPattern(identifier(unusedName), voidZero()) : null,
    declaration: variableDeclaration('let', pattern.type === 'ArrayPattern'
      ? renderDestructureDeclarators([{ id: pattern, init: identifier(receiverName) }], { embed })
      : pattern.properties.flatMap(prop => {
        const owner = identifier(receiverName);
        const selected = plan.staticReads?.get(prop);
        if (!selected) return renderDestructureDeclarators([{ id: { ...pattern, properties: [prop] }, init: owner }], { embed });
        const { meta, pure } = selected;
        const test = missingStaticTest(meta.key, cloneNode(owner), meta.selectedWriter, injectImport);
        const value = identifier(injectImport(pure.entry, pure.hintName));
        return variableDeclarator(embed(prop.value), conditionalExpression(test, value, memberFromKeyName(owner, meta.key)));
      })),
  };
}

// A catch or for-x head captures the receiver in its own activation. The body keeps the
// source binding kind, or writes the original assignment targets; only the fresh head is const.
// Bindings allocate the refs and pass distinct read/write nodes where their trackers require it.
export function renderDestructureHeadCapture(pattern, {
  binding,
  receiver,
  nativeReceiver,
  kind = 'let',
  assignment = false,
  embed = node => node,
}) {
  const value = nativeReceiver
    ? conditionalExpression(binaryExpression('===', cloneNode(receiver), identifier(nativeReceiver)), identifier(nativeReceiver), receiver)
    : receiver;
  return {
    head: assignment ? variableDeclaration('const', [variableDeclarator(embed(binding))]) : embed(binding),
    statement: renderDestructureStatements([{ id: pattern, init: value }], { kind: assignment ? null : kind, embed })[0],
  };
}

export function objectPattern(properties) {
  return { type: 'ObjectPattern', properties };
}

// CopyDataProperties after a pattern already read its excluded property. A second
// exclusion pattern would Get it again. Check each descriptor immediately before
// its value, since an earlier getter can delete or replace a later own property.
export function renderObjectRestAfterRead(receiver, excluded, { injectImport, mintRef, rest }) {
  const source = mintRef();
  const result = mintRef();
  const keys = mintRef();
  const index = mintRef();
  const key = mintRef();
  const descriptor = mintRef();
  const ownKeys = identifier(injectImport('reflect/own-keys', 'Reflect$ownKeys'));
  const getDescriptor = identifier(injectImport('object/get-own-property-descriptor', 'Object$getOwnPropertyDescriptor'));
  const define = identifier(injectImport('object/define-property', 'Object$defineProperty'));
  // Only a primitive needs a stand-in for Reflect.ownKeys. Its enumerable own
  // properties are string indices. Passing objects through preserves Proxy traps.
  const objectSource = logicalExpression(
    '||',
    binaryExpression('===', unaryExpression('typeof', identifier(source)), literal('object')),
    binaryExpression('===', unaryExpression('typeof', identifier(source)), literal('function')),
  );
  const keySource = conditionalExpression(
    objectSource,
    identifier(source),
    objectExpression([{ type: 'SpreadElement', argument: identifier(source) }]),
  );
  const data = objectExpression([
    objectProperty(identifier('__proto__'), literal(null)),
    objectProperty(identifier('value'), memberExpression(identifier(source), identifier(key), { computed: true })),
    ...['enumerable', 'configurable', 'writable'].map(name => objectProperty(identifier(name), literal(true))),
  ]);
  function declare(name, value, kind = 'const') {
    return variableDeclaration(kind, [variableDeclarator(identifier(name), value)]);
  }
  // The printer enters both synthetic bodies at the rest expression. An unlocated
  // block advances its comment cursor to EOF and drops subsequent source comments.
  function restBlock(statements) {
    return { ...blockStatement(statements), start: rest.start, end: rest.start };
  }
  const descriptorRead = logicalExpression(
    '&&',
    excluded.map(name => binaryExpression('!==', identifier(key), name))
      .reduce((left, right) => logicalExpression('&&', left, right)),
    callExpression(getDescriptor, [identifier(source), identifier(key)]),
  );
  const copy = {
    type: 'IfStatement',
    test: logicalExpression('&&', identifier(descriptor), memberFromKeyName(identifier(descriptor), 'enumerable')),
    consequent: expressionStatement(callExpression(define, [identifier(result), identifier(key), data])),
    alternate: null,
  };
  const loop = {
    type: 'ForStatement',
    init: declare(index, literal(0), 'let'),
    test: binaryExpression('<', identifier(index), memberFromKeyName(identifier(keys), 'length')),
    update: assignmentExpression('+=', identifier(index), literal(1)),
    body: restBlock([
      declare(key, memberExpression(identifier(keys), identifier(index), { computed: true })),
      declare(descriptor, descriptorRead),
      copy,
    ]),
  };
  const body = restBlock([
    declare(result, objectExpression([])),
    declare(keys, callExpression(ownKeys, [keySource])),
    loop,
    { type: 'ReturnStatement', argument: identifier(result) },
  ]);
  return callExpression(arrowFunctionExpression([identifier(source)], body), [receiver]);
}

// A data property in a rendered object or pattern.
export function objectProperty(key, value, { computed = false } = {}) {
  return { type: 'Property', kind: 'init', method: false, shorthand: false, computed, key, value };
}

// A getter delays one captured receiver read until the surviving pattern consumes its slot.
export function objectGetter(key, value, { computed = false } = {}) {
  return {
    ...objectProperty(key, {
      type: 'FunctionExpression',
      id: null,
      params: [],
      body: blockStatement([{ type: 'ReturnStatement', argument: value }]),
      generator: false,
      async: false,
      expression: false,
    }, { computed }),
    kind: 'get',
  };
}

export function bareImport(path) {
  return { type: 'ImportDeclaration', specifiers: [], source: literal(path), attributes: [] };
}

// A filtered top-level import still suspends the module at its original statement.
export function awaitedImport(path = null) {
  const argument = path === null ? literal(0) : { type: 'ImportExpression', source: literal(path), options: null };
  return expressionStatement({ type: 'AwaitExpression', argument });
}

export function defaultImport(name, path) {
  return {
    type: 'ImportDeclaration',
    specifiers: [{ type: 'ImportDefaultSpecifier', local: identifier(name) }],
    source: literal(path),
    attributes: [],
  };
}

export function bareRequire(path, optional = false) {
  const call = callExpression(identifier('require'), [literal(path)], { optional });
  return expressionStatement(optional ? chainExpression(call) : call);
}

export function varRequire(name, path) {
  return variableDeclaration('var', [variableDeclarator(identifier(name), callExpression(identifier('require'), [literal(path)]))]);
}

// A hoisted export can run before module evaluation. Memoize the first successful load, including undefined.
export function renderHoistedLoad(name, load) {
  const body = blockStatement([
    variableDeclaration('var', [variableDeclarator(identifier('value'), load)]),
    expressionStatement(assignmentExpression('=', identifier(name), returningFunction([], identifier('value')))),
    { type: 'ReturnStatement', argument: identifier('value') },
  ]);
  return { type: 'FunctionDeclaration', id: identifier(name), params: [], async: false, generator: false, body };
}

// a deep clone for node REUSE (a receiver spliced into two slots must not share identity -
// the walkers and the printer's loc pass mutate in place); loc/start/end survive the copy
// so a cloned user node keeps its mapping. a copy stands in for its original, so the writes the
// original holds may leave the tree with it - noted for the lookups to check
export function cloneNode(node) {
  for (const item of Array.isArray(node) ? node : [node]) noteRenderRetiredWrites(item);
  return copyNode(node);
}

function copyNode(node) {
  if (Array.isArray(node)) return node.map(item => copyNode(item));
  if (!node || typeof node !== 'object') return node;
  const out = {};
  // eslint-disable-next-line no-restricted-syntax -- perf: AST hot path, plain objects
  for (const key in node) out[key] = copyNode(node[key]);
  return out;
}

// --- the injected import set, rendered ---

// the ONE spelling of the injected imports, in the one order both emitters print: globals
// as side-effect imports, pure entries as default-import bindings, the require dialect
// swapping both statement forms. returns { node, key } pairs - `key` is the canonical-order
// key the babel binding's late import-region reorder tracks per node
// minted imports carry no source span, so the printer maps them nowhere
export function renderInjectedImportNodes({
  globalModules,
  pureEntries,
  importStyle,
  resolve,
  globalPackages = null,
}) {
  const isRequire = importStyle === 'require';
  const rendered = [];
  for (const moduleName of sortByPolyfillOrder(globalModules)) {
    // each global module resolves under the package it was recognised under - the emitter's own
    // for what it injected, the user's for what the scan adopted from the source
    const path = resolve(`modules/${ moduleName }`, globalPackages?.get(moduleName));
    rendered.push({ node: isRequire ? bareRequire(path) : bareImport(path), key: moduleName });
  }
  for (const [source, name] of [...pureEntries].sort(([a], [b]) => polyfillOrderComparator(a, b))) {
    const path = resolve(source);
    rendered.push({ node: isRequire ? varRequire(name, path) : defaultImport(name, path), key: source });
  }
  return rendered;
}

// `__proto__:` in an OBJECT LITERAL is the prototype-setter form, not an own property - a
// synth literal mirroring a `__proto__` pattern key must spell it COMPUTED
// (`['__proto__']:`) so the destructured read gets an OWN property and the literal keeps
// its own prototype; both legs' synth renders ask this one rule
function synthKeyMustBeComputed(keyNode) {
  if (keyNode?.type === 'Identifier') return keyNode.name === '__proto__';
  const literalish = keyNode?.type === 'Literal' || keyNode?.type === 'StringLiteral';
  return literalish && keyNode.value === '__proto__';
}

// --- host slots: an already-host-dialect subtree riding inside a canonical shell ---

// the wrapper type a binding's own subtree travels under through the canonical renders
export const HOST_SLOT = 'CoreJsHostSlot';

// the unplugin leg's host dialect IS canonical ESTree, so it never mints this wrapper (its
// renders embed the subtree directly); the babel binding wraps each embedded babel subtree
// in a host slot, and its converter unwraps the slot at the insertion boundary, passing the
// subtree through unconverted. The wrapper never survives into an inserted tree.
// An explicitly open optional call can extend a new canonical chain; ordinary host
// slots remain sealed, even when their source contains optional syntax.
export function hostSlot(node, { chain = false } = {}) {
  return chain ? { type: HOST_SLOT, node, chain: true } : { type: HOST_SLOT, node };
}

// ... and the host node a slot carries, for a render that asks about its shape
export function hostSlotNode(node) {
  return node?.type === HOST_SLOT ? node.node : node;
}

// --- destructure renders (growing per cluster demand) ---

// the literal spelling of one render-plan entry: the source key node when the prop was
// plain, the resolved plain name when a literal-computed spelling collapsed onto it, the
// computed identifier for a `[k]` slot
export function synthEntryKey({ keyNode, dedupKey, slotKey, lookupKey, computedKey = false }, { resolvedSpelling = false } = {}) {
  // the nested mirror spells the RESOLVED name (`{ Array: { from: _X } }`); the flat
  // literal keeps the source spelling (`['from']: _X` / `[k]: _X`), both the babel shapes
  if (resolvedSpelling) {
    const key = isValidIdentifierName(lookupKey) && lookupKey !== '__proto__' ? identifier(lookupKey) : literal(lookupKey);
    return { key, computed: synthKeyMustBeComputed(key) };
  }
  if (keyNode) {
    // a NUMERIC source key respells as its string form in the synth literal (`0:` -> `"0":`,
    // the passthrough reading `Object["0"]`) - both dialects spell such a key their own way
    // (estree `Literal`, babel `NumericLiteral`), and the respelling is what erases that
    if (keyNode.type === 'NumericLiteral' || (keyNode.type === 'Literal' && typeof keyNode.value === 'number')) {
      return { key: literal(String(keyNode.value)), computed: computedKey };
    }
    // ... every other source key is CARRIED, not rebuilt: it is the caller's own node in the
    // caller's own dialect. `fromSource` marks it, and the caller MUST clone before embedding -
    // the node still sits in the source pattern, and one node in two tree positions aliases
    // every later mutation (a span stamp, a key swap, a skip mark) across both
    return { key: keyNode, computed: computedKey, fromSource: true };
  }
  const bracket = /^\[(?<name>[$a-z_][\w$]*)\]$/i.exec(slotKey);
  if (slotKey === dedupKey && bracket) return { key: identifier(bracket.groups.name), computed: true };
  // a FOLDED computed key (an SE prefix, a literal spelling) lands as its string literal,
  // and its passthrough reads back computed with the same literal - the babel spelling
  return { key: literal(lookupKey), computed: false };
}

// Bind the saved slot spelling to its live source key or injected well-known symbol.
// A native well-known key needs no symbol import. Native key cloning may retain
// directive comments; the key's meaning and computed form belong to this renderer.
export function renderSynthEntryKey(entry, {
  resolvedSpelling = false,
  resolvePure,
  injectImport,
  cloneHost = cloneNode,
  embed = node => node,
}) {
  if (entry.wksSpelling) {
    const pure = resolvePure(symbolStaticMeta(entry.wksSpelling));
    const key = pure ? identifier(injectImport(pure.entry, pure.hintName)) : memberFromKeyName(identifier('Symbol'), entry.wksSpelling);
    return { key, computed: true };
  }
  const spelled = synthEntryKey(entry, { resolvedSpelling });
  return { ...spelled, key: spelled.fromSource ? embed(cloneHost(spelled.key)) : spelled.key };
}

// Bind a decided surface once: preserved source values keep their host dialect, while
// an imported surface uses the canonical identifier builder.
function renderProxyCollapseBase(base, { injectImport, embed, carry, effects = [] }) {
  const source = base.alias ?? base.keep;
  // An alias already carried by an effect is a new read, not another copy of that source slot.
  const value = base.alias && effects.some(effect => subtreeContainsNode(effect, base.alias)) ? identifier(base.alias.name)
    : source ? embed(carry(source)) : identifier(injectImport(base.pure.entry, base.pure.hintName));
  // A member target cannot be re-read. A local parameter preserves the assignment's
  // value and early throw without introducing destructuring after external lowering.
  if (base.read && !base.read.object) {
    const memo = identifier('value');
    return renderSynthActivation(
      conditionalExpression(nullFirstGuardTest(memo), renderAliasHeldProbeRead(base.read, literal(null)), identifier(memo.name)),
      { memo, argument: value, checkNullish: false },
    );
  }
  // The plan permits rereading only an identifier. Its source comments belong to the kept write.
  return base.read ? sequenceExpression([value, conditionalExpression(
    nullFirstGuardTest(identifier(base.read.object.name)),
    renderAliasHeldProbeRead(base.read, literal(null)),
    identifier(base.read.object.name),
  )]) : value;
}

// A declined navigation owns one replacement base and the effects of its dropped span.
// Bindings choose source cloning/identity; they do not choose the landing or replay order.
export function renderDeclinedNavigation(plan, {
  injectImport,
  embed = node => node,
  cloneHost = cloneNode,
  carryEffect = cloneHost,
}) {
  const base = renderProxyCollapseBase(plan.base, { injectImport, embed, carry: cloneHost, effects: plan.effects });
  return plan.effects.length
    ? sequenceExpression([...plan.effects.map(effect => embed(carryEffect(effect))), base]) : base;
}

// the collapsed spelling of a proxy-receiver plan (`planProxyReceiver` holds the decision -
// which hops drop, whether the root is swapped, kept or aliased, where harvested effects
// ride, whether an erased hop's guard re-hangs). `embed` wraps the plan's carried nodes,
// which are in the CALLER's dialect: identity where that dialect is canonical, `hostSlot`
// for the babel binding, whose converter passes such a subtree through unconverted.
// `carrySource`: a render whose caller REPLACES the source subtree embeds the carried nodes
// by IDENTITY instead of cloning - a kept user write (`g = globalThis` riding as harvested SE)
// is the node the scope tracker's violation records point at, and a clone in its place
// stranded those records on the detached original, so every later placement-gated trust ask
// about the alias failed and two identical sources in one file rendered differently. a caller
// whose source STAYS in the tree (a memo re-read target, a synth argument) keeps the clone -
// one node in two tree positions aliases every later mutation across both
export function renderProxyReceiverPlan(plan, { injectImport, embed = node => node, carrySource = false, cloneHost = cloneNode }) {
  const carry = carrySource ? node => node : cloneHost;
  if (plan.kind === 'member') {
    const inner = renderProxyReceiverPlan(plan.inner, { injectImport, embed, carrySource, cloneHost });
    return inner ? memberExpression(inner, embed(carry(plan.property)), { computed: plan.computed }) : null;
  }
  // a `keep` root is carried like an alias - the substrate re-visits it, so its own
  // proxy root still earns the pure rewrite there
  const rootBinding = renderProxyCollapseBase(plan.rootBinding, { injectImport, embed, carry, effects: plan.harvestedSE });
  const rootNode = plan.harvestedSE.length
    ? sequenceExpression([...plan.harvestedSE.map(expr => embed(carry(expr))), rootBinding])
    : rootBinding;
  return memberExpression(rootNode, embed(carry(plan.property)), { computed: plan.computed, optional: !!plan.optional });
}

// Spell a decided outer collapse with the same base and retained-tail renderers as a
// receiver collapse. A store's value effects stay inside its RHS. Only an in-place write
// carries its outer prefix by identity: it replaces that source span, whose write-origin
// records must still point at the retained writes. Other source occurrences are cloned.
export function renderOuterCollapseValue(plan, { injectImport, cloneHost = cloneNode, embed = node => node }) {
  function bind(base) {
    return renderProxyCollapseBase(base, { injectImport, embed, carry: cloneHost, effects: plan.prefix });
  }
  function clone(node) {
    return embed(cloneHost(node));
  }
  function sequence(prefix, value) {
    return prefix.length ? sequenceExpression([...prefix.map(clone), value]) : value;
  }
  function tail(hops, base) {
    return renderNavCollapseTail({ hops, collapseIdx: -1 }, base, { cloneHost: clone });
  }
  if (plan.kind === 'write' || plan.kind === 'write-in-place') {
    const inner = tail(plan.innerTail, bind({ pure: plan.innerPure }));
    const write = assignmentExpression('=', clone(plan.write.left), sequence(plan.storedEffects, inner));
    if (plan.kind === 'write-in-place') return sequenceExpression([...plan.prefix.map(node => embed(node)), write]);
    // Resolve the outer base even when the retained tail reads the write: the caller's
    // import collector subsequently prunes an unused binding, as for ordinary collapses.
    const base = tail(plan.valuePosition ? plan.tail : [], bind(plan.base));
    return plan.readsOffWrite ? tail(plan.tail, sequence(plan.prefix, write))
      : sequenceExpression([...plan.prefix.map(clone), write, base]);
  }
  const base = sequence(plan.prefix, bind(plan.base));
  return plan.kind === 'store' ? base : tail(plan.tail, base);
}

// Render the saved memo landing through its live source slots. Prefixes and erased
// navigation effects run once before the target; no query reads the generated tree.
export function renderMemoReadTarget(plan, { injectImport, embed = node => node, cloneHost = cloneNode }) {
  if (!plan) return null;
  function clone(node) {
    return cloneHost(plan.readSource(node));
  }
  let target = plan.pure ? identifier(injectImport(plan.pure.entry, plan.pure.hintName))
    : plan.probe ? renderClaimProbe(plan.probe, { injectImport, embed, cloneHost: clone })
    : renderProxyReceiverPlan(plan.plan, { injectImport, embed, cloneHost: clone });
  if (!target) return null;
  if (plan.plan?.kind === 'member' || plan.plan?.optional) target = chainExpression(target);
  const ahead = [...plan.prefix, ...plan.se].map(node => embed(clone(node)));
  return ahead.length ? sequenceExpression([...ahead, target]) : target;
}

// Synthesized properties always define own data slots. A plain __proto__ key
// would set the object's prototype; a computed identifier would read a binding.
export function renderSynthProperty(key, value, { computed = false } = {}) {
  return !computed && synthKeyMustBeComputed(hostSlotNode(key))
    ? objectProperty(literal('__proto__'), value, { computed: true })
    : objectProperty(key, value, { computed });
}

// a member hop spelled by KEY NAME: a valid identifier reads after a dot, anything else
// reads computed with its string (`_globalThis["App-Key"]`)
// a canonical array index reads as a number (`w[1]`), every other non-identifier key as its string
export function memberFromKeyName(object, keyName, options = {}) {
  if (isValidIdentifierName(keyName)) return memberExpression(object, identifier(keyName), options);
  const index = /^(?:0|[1-9]\d*)$/.test(keyName) ? Number(keyName) : NaN;
  return memberExpression(object, literal(Number.isSafeInteger(index) ? index : keyName), { ...options, computed: true });
}

// the SLOT READ off a receiver base: a key the literal spelled as a STRING reads back computed
// with that same string (`"k": recv["k"]`, `"0": recv["0"]`) - a dot form would print different
// source text for the same read, and a numeric / string key has no identifier to spell after a
// dot at all; every other key reads through its resolved name
export function renderSynthSlotRead({ base, key, computed, lookupKey }) {
  // a host-slotted key is the caller's own node passing through - its SPELLING still decides
  const spelled = hostSlotNode(key);
  const literalKey = !computed && PRIMITIVE_LITERAL_TYPES.has(spelled.type);
  return memberExpression(
    base,
    computed || literalKey || spelled.name === lookupKey ? cloneNode(key) : identifier(lookupKey),
    { computed: computed || literalKey },
  );
}

// --- the short-circuit guard both bindings print ---

// a check safe as a STATEMENT-leading token. only an identifier or `this` can reach a test slot
// bare (a memo-free receiver admits nothing else, and `super` cannot head an optional chain)
function isLeadingIdentLike(node) {
  return node?.type === 'Identifier' || node?.type === 'ThisExpression';
}

// the ONE null-test spelling: an identifier-like check reads `x == null`, anything else puts the
// literal FIRST (`null == (_ref = x)`). the corpus holds both forms, so the rule is a spelling
// canon, not a preference - it was written twice, once per binding, and the two agreed by
// convention rather than by construction. `embed` wraps the carried check for a binding whose
// dialect is not canonical; the SHAPE question is asked of the raw node, so it is asked first
export function nullGuardTest(check, { embed = node => node } = {}) {
  return isLeadingIdentLike(hostSlotNode(check))
    ? binaryExpression('==', embed(check), literal(null))
    : binaryExpression('==', literal(null), embed(check));
}

// A live residual reads its decided constructor, or the member on its source surface. A
// supplied guard carries the source value and must remain the member's receiver even
// when the traversal temporarily used a defined constructor. Host conversion is external;
// the `prefix` embed role lets a native drain retain its pending child edits.
// An accepted source read already includes its guard and member; reuse it without
// re-deriving either from the live initializer or registering an unconditional import.
// A guarded native branch may be undefined: its pattern default stays live and reads once.
// An alias probe supplies the receiver, not the anchor value. Its own identity narrow
// and the constructor narrow share the member canon; source slots are cloned before host embedding.
export function renderResidualAnchor({
  anchor,
  anchorNode,
  computed = false,
  anchorPure,
  receiver,
  receiverPure,
  receiverNode,
  guarded,
  narrow,
  probe,
  read,
  prefix = [],
  defaultValue,
}, {
  injectImport,
  mintRef,
  cloneHost = cloneNode,
  embed = node => node,
}) {
  function source(node, role) {
    return embed(cloneHost(node, role), role);
  }
  let value;
  if (narrow) {
    const ref = mintRef();
    // Keep the probe on a captured holder. A later parsed pass must still see the
    // throwing read, including when the holder was an inline store in the source.
    const holder = probe?.narrow ? identifier(mintRef()) : null;
    const capture = holder ? renderCtorIdentityNarrow(
      probe.narrow,
      renderAliasHeldProbeRead({ ...probe.aliasProbe, innerKeys: [] }, cloneNode(holder)),
      {
        injectImport,
        spellRecv: () => cloneNode(holder),
        captureReceiver: renderProbeSource(probe.capture, { injectImport, cloneHost, embed }),
      },
    ) : probe ? renderClaimProbe(probe, { injectImport, cloneHost, embed }) : source(narrow.captureReceiver);
    value = renderCtorIdentityNarrow(narrow, memberFromKeyName(identifier(ref), anchor), {
      injectImport,
      spellRecv: () => identifier(ref),
      captureReceiver: capture,
    });
  } else if (guarded) {
    const base = probe ? renderClaimProbe(probe, { injectImport, cloneHost, embed }) : source(guarded);
    value = anchorNode ? memberExpression(base, source(anchorNode), { computed }) : memberFromKeyName(base, anchor);
  } else if (read) value = source(read);
  else if (anchorPure) {
    value = identifier(injectImport(anchorPure.entry, anchorPure.hintName));
    if (anchorPure.writer) value = renderRepeatedGlobalValue(anchorPure.key, anchorPure.writer, value, injectImport);
  } else {
    const base = receiverNode ? source(receiverNode)
      : receiverPure ? identifier(injectImport(receiverPure.entry, receiverPure.hintName)) : identifier(receiver);
    value = memberFromKeyName(base, anchor);
  }
  if (defaultValue) {
    const ref = identifier(mintRef());
    value = renderInstanceDefaultGuard({ assignedRef: ref, call: value, reread: cloneNode(ref), defaultValue: source(defaultValue) });
  }
  return prefix.length ? sequenceExpression([
    ...prefix.map(node => source(node, 'prefix')),
    ...value.type === 'SequenceExpression' ? value.expressions : [value],
  ]) : value;
}

// Keep an initializer's prefix/store ahead of its decided residual value. Query products
// carry pure descriptors, never registered imports; source slots are cloned only on apply.
export function renderResidualAnchorInit(init, surface, replacement, { injectImport, embed = cloneNode }) {
  const value = replacement ?? (surface.pure ? identifier(injectImport(surface.pure.entry, surface.pure.hintName)) : embed(surface.tail));
  if (surface.shape === 'guard') return value;
  if (surface.shape === 'ident') return replacement ?? init;
  if (surface.shape === 'seq') {
    return sequenceExpression([...(surface.prefix ?? surface.init.expressions.slice(0, -1)).map(embed), value]);
  }
  return sequenceExpression([surface.init, value]);
}

// the LITERAL-FIRST spelling as a rule of its own, for a test that may be composed with others:
// a chain is ONE test, and mixing the two forms inside it printed two spellings for one rule. the
// nav-guard channels take this form for a single test too - their test is built to be joinable
export function nullFirstGuardTest(check, { embed = node => node } = {}) {
  return binaryExpression('==', literal(null), embed(check));
}

// a disjunct chain: one check keeps the shape rule, several spell literal-first and fold with `||`
export function composeNullGuardTest(checks, { embed = node => node } = {}) {
  if (!checks?.length) return null;
  if (checks.length === 1) return nullGuardTest(checks[0], { embed });
  return checks
    .map(check => nullFirstGuardTest(check, { embed }))
    .reduce((left, right) => logicalExpression('||', left, right));
}

// Keep the source member in place so an outer call or tag retains its reference.
export function retainSealedClaimTail(tail, memberType = 'MemberExpression') {
  if (tail) {
    tail.type = memberType;
    tail.optional = true;
  }
}

// Parentheses end the callee's optional chain. Its missing value still invokes the
// outer call: ordinary calls evaluate arguments and throw; optional calls skip them.
// The host embeds argument slots so their own claims stay live in either branch.
export function renderSealedCallFallback(call, { embed = cloneNode, deleted = false } = {}) {
  if (!call) return deleted ? literal(true) : undefined;
  const invocation = callExpression(voidZero(), call.arguments.map(embed), { optional: call.optional });
  const expression = call.optional ? chainExpression(invocation) : invocation;
  return deleted ? unaryExpression('delete', expression) : expression;
}

// the short-circuit itself: a nullish test yields its fallback (normally `void 0`), everything else the live branch.
// `test` arrives BUILT (the channels compose their own disjuncts and reuse rendered tests).
// every guard minted here is OUR render, never a user ternary, so the factory marks it: an
// alias whose init lands this shape classifies through the defined branch (the resolve arm
// consults the mark), where an unmarked user conditional of the same spelling must decline
export function renderShortCircuitGuard(test, alternate, consequent = voidZero()) {
  return markRenderedStoredValue(conditionalExpression(test, consequent, alternate));
}

// ... and its twin for a `delete` the chain continues into: a delete of a short-circuited chain is
// `true` without evaluating any of it, anything else evaluates and deletes exactly as written. so the
// whole operator rides the alternate - a `?.` re-hung off the guard's value instead takes a claim
// that yields `undefined` for the short-circuit, and answers `true` where the source throws past it.
// A sealed outer call supplies its own fallback to preserve argument effects and throws.
export function renderDeleteShortCircuitGuard(test, operand, consequent = literal(true)) {
  return conditionalExpression(test, consequent, unaryExpression('delete', operand));
}

// the synth value keeps its probe, each side of that probe's effects, and the source fallback.
// a memo spells only its parameter probe inside the body and carries the fallback around the call.
function renderSynthReceiverGuard({ probe = null, ahead = [], after = [], fallback = null }, value, { embed = node => node } = {}) {
  let rendered = after.length ? sequenceExpression([...after.map(node => embed(cloneNode(node))), value]) : value;
  if (probe) rendered = renderShortCircuitGuard(nullFirstGuardTest(probe, { embed: node => embed(cloneNode(node)) }), rendered);
  if (ahead.length) rendered = sequenceExpression([...ahead.map(node => embed(cloneNode(node))), rendered]);
  return fallback ? logicalExpression(fallback.operator, rendered, embed(cloneNode(fallback.right))) : rendered;
}

// A partial synth evaluates its receiver once, then reads unresolved slots through
// a stable tail or an activation parameter. The parameter's null test stays
// inside that activation; the source fallback stays outside it. An unguarded nullish
// receiver stays nullish so the native pattern rejects it before any binding or key.
// A proven defined source needs no null arm. A fully served synth has no memo and
// uses the original guard directly.
export function renderSynthActivation(
  value,
  { guard = null, memo = null, argument = null, reusable = false, checkNullish = true } = {},
  { embed = node => node } = {},
) {
  if (!memo) return guard ? renderSynthReceiverGuard(guard, value, { embed }) : value;
  const body = guard ? renderSynthReceiverGuard({ probe: memo }, value, { embed })
    : checkNullish ? conditionalExpression(nullFirstGuardTest(memo, { embed }), embed(cloneNode(memo)), value) : value;
  if (reusable) return sequenceExpression([embed(argument), body]);
  const call = callExpression(returningFunction([embed(cloneNode(memo))], body), [embed(argument)]);
  return guard ? renderSynthReceiverGuard({ fallback: guard.fallback }, call, { embed }) : call;
}

// the RENDER of an `in`-expression plan (`planInExpression` decides the kind): what each kind
// puts in place, with the leading effects the plan harvested riding ahead of it. the surgery
// stays with the binding - a `swapLeft` result replaces only the LHS, so the RHS keeps the
// visited state its own traversal gave it, and `leadingSe` then wraps what is left standing
export function renderInExpressionPlan(plan, { injectImport, embed = node => node, cloneSource = null }) {
  const leadingSe = plan.leadingSe.map(effect => embed(cloneNode(effect)));
  function withLeadingSe(core) {
    return leadingSe.length ? sequenceExpression([...leadingSe, core]) : core;
  }
  // the membership test stays LIVE (it carries the throw) and the answer follows it
  if (plan.kind === 'fold-after-test') return { replace: sequenceExpression([embed(cloneSource()), literal(true)]) };
  if (plan.kind === 'written-presence') return { replace: logicalExpression(
    '||',
    embed(cloneSource()),
    unaryExpression('!', identifier(plan.flag(injectImport))),
  ) };
  if (plan.kind === 'symbol') {
    const name = injectImport(plan.entry, plan.hint);
    if (!plan.call) return { swapLeft: identifier(name), leadingSe };
    function helperCall() {
      return callExpression(identifier(name), [embed(cloneNode(plan.right))]);
    }
    // the realm-guarded spelling: one identity branch per realm the receiver was written with
    // answers the helper, innermost-last, and the source test is what a receiver matching none of
    // them falls through to (`realm === _globalThis ? _isIterable(x) : realm.Symbol.iterator in x`).
    // The RHS is spelled in mutually exclusive branches and evaluates only once.
    // The raw branch's own `Symbol` read stays a read off a written binding, which the member
    // census recognises as the alternate of an emitted guard and leaves alone
    if (plan.realmGuard) {
      const raw = leadingSe.length ? binaryExpression(
        'in',
        memberFromKeyName(memberFromKeyName(embed(cloneNode(plan.realmGuard.receiver)), 'Symbol'), 'iterator'),
        embed(cloneNode(plan.right)),
      ) : embed(cloneSource());
      const guarded = plan.realmGuard.realms.reduceRight((alternate, realm) => conditionalExpression(
        binaryExpression('===', embed(cloneNode(plan.realmGuard.receiver)), identifier(injectImport(realm.entry, realm.hintName))),
        helperCall(),
        alternate,
      ), raw);
      return { replace: withLeadingSe(guarded) };
    }
    // the helper CONSUMES the operand the way `in` did - it throws on a nullish one, and that
    // CALL is the node that throws. it sits at the TAIL when leading effects wrap it: a
    // binding marking the whole replacement would mark the sequence, and the reader - which asks
    // the node it is about to lift a guard out of - would never see the mark
    return { replace: withLeadingSe(helperCall()), throwsAtTail: true };
  }
  // the polyfill is always defined, so the membership test is constantly true
  return { replace: withLeadingSe(literal(true)) };
}

// A decided probe read, off its alias holder or guarded pattern value. A live computed
// pattern key is supplied as a node; other keys retain their source computed spelling.
// Only the read is owned, so claims inside its receiver and key remain independent.
export function renderAliasHeldProbeRead(probe, object, own = markRenderedProbeRead) {
  const base = (probe.innerKeys ?? []).reduce((acc, key) => own(memberFromKeyName(acc, key)), object);
  return own(probe.property
    ? memberExpression(base, probe.property, { computed: true })
    : probe.computed ? memberExpression(base, literal(probe.key), { computed: true })
    : memberExpression(base, identifier(probe.key)));
}

// Carry facts onto a source clone without re-resolving it. Nested claims may erase
// wrappers or replace a spine segment: only surviving source identities own facts.
// Independent child slots remain the host's live source, outside this snapshot.
export function cloneProbeSourceSlot(slot, cloneHost = cloneNode) {
  const source = cloneHost(slot.source);
  const served = [];
  const deopt = [];
  let root = null;
  for (let original = slot.source, copy = source; original && copy;
    original = receiverSpineChild(original), copy = receiverSpineChild(copy)) {
    if (slot.served.includes(original)) served.push(copy);
    if (slot.deopt.includes(original)) deopt.push(copy);
    if (original === slot.root?.node && original.name === slot.root.name) root = { ...slot.root, node: copy };
  }
  return { ...slot, source, served, deopt, root };
}

// Apply the decided root and optional facts to an independently owned source spine.
function renderProbeSource(slot, { injectImport, cloneHost = cloneNode, embed = node => node, own = markRenderedProbeRead }) {
  const { source, served, deopt, root } = cloneProbeSourceSlot(slot, cloneHost);
  for (const node of served) own(node);
  for (const node of deopt) {
    if (node.type === 'OptionalMemberExpression') node.type = 'MemberExpression';
    node.optional = false;
  }
  if (root) root.node.name = injectImport(root.pure.entry, root.pure.hintName);
  return embed(source);
}

// The common guard-test spelling. Hosts clone/embed source slots and own their traversal marks;
// base selection, prefix order, the retained tail and a kept write are already decided facts.
export function renderNavGuardTest(test, { injectImport, cloneHost = cloneNode, embed = node => node, own = markRenderedProbeRead }) {
  const context = { injectImport, cloneHost, embed, own };
  const prefix = test.prefix?.map(slot => renderProbeSource(slot, context)) ?? [];
  if (test.source) {
    const probe = renderProbeSource(test.source, context);
    return prefix.length ? sequenceExpression([...prefix, probe]) : probe;
  }
  return test.base ? own(renderNavGuardTestBase(test.base, { prefix, injectImport }))
    : renderNavCollapseValue({ hops: test.tail, collapseIdx: -1 }, identifier(injectImport(test.pure.entry, test.pure.hintName)), {
      prefix,
      cloneHost: node => embed(cloneHost(node)),
      own,
    });
}

// Compose the retained navigation tail over its leaf, with effects inside the receiver slot.
// A guarded caller places this whole value in the alternate, so an absent probe reads no tail.
export function renderNavCollapseValue(plan, base, { prefix = [], cloneHost = node => node, own = node => node } = {}) {
  const leaf = prefix.length ? sequenceExpression([...prefix, base]) : base;
  const built = renderNavCollapseTail(plan, leaf, { cloneHost, own });
  return plan.hops.slice(plan.collapseIdx + 1).some(hop => hop.liveOptional) ? chainExpression(built) : built;
}

// A direct read or guarded pattern value. Shared source facts preserve live child claims while
// served reads are marked individually, so requeue cannot erase the probe's own throw.
export function renderClaimProbe(plan, { injectImport, cloneHost = cloneNode, embed = node => node }) {
  const context = { injectImport, cloneHost, embed };
  function pure(entry) {
    return identifier(injectImport(entry.entry, entry.hintName));
  }
  function clone(node) {
    return embed(cloneHost(node));
  }
  function sequence(effects, value) {
    return effects.length ? sequenceExpression([...effects, value]) : value;
  }
  const own = markRenderedProbeRead;
  if (plan.kind === 'alias') {
    const object = renderProbeSource(plan.object, context);
    // A later pass may collapse a plain realm hop over a stored window. The
    // stored value must still reject nullish before the probe reads its key.
    const receiver = plan.coerceHolder ? assignmentExpression('=', objectPattern([]), object) : object;
    return renderAliasHeldProbeRead(plan.aliasProbe, receiver, own);
  }
  if (plan.kind === 'stored' || plan.kind === 'read' || plan.leafPlan?.leafIsProbe) {
    return renderProbeSource(plan.test.source, context);
  }
  const { test, navPlan, leafPlan } = plan;
  const probe = renderNavGuardTest(test, context);
  let guarded;
  if (plan.kind !== 'nav' && !leafPlan.leafPure && !leafPlan.leafBasePure) {
    // Read an unbacked leaf on the tested receiver once, without a shadowable global
    // name. Its key effects run only in the reached branch; backed hops stay folded.
    const effects = plan.alternateEffects ?? [];
    guarded = chainExpression(own(effects.length
      ? memberExpression(probe, sequence(effects.map(clone), literal(leafPlan.leafName)), { computed: true, optional: true })
      : memberFromKeyName(probe, leafPlan.leafName, { optional: true })));
  } else {
    let alternate = plan.kind === 'nav' ? renderNavCollapseValue(navPlan, pure(navPlan.leafPure), { cloneHost: clone, own })
      : leafPlan.leafPure ? pure(leafPlan.leafPure)
      : plan.foldLeafOntoBase ? pure(leafPlan.leafBasePure)
      : own(memberFromKeyName(pure(leafPlan.leafBasePure), leafPlan.leafName));
    if (plan.alternateEffects?.length) alternate = sequence(plan.alternateEffects.map(clone), alternate);
    guarded = renderShortCircuitGuard(nullFirstGuardTest(probe), alternate);
  }
  const read = plan.boundary.member ? own(plan.boundary.member.computed
    ? memberExpression(guarded, plan.keyNode ? clone(plan.keyNode) : literal(plan.key), { computed: true })
    : memberFromKeyName(guarded, plan.key)) : guarded;
  return sequence(plan.prefix.map(clone), read);
}

// Apply the fallback's decided receiver and ordered effects. Probe slots keep their
// own canonical render; every other slot is borrowed source in the host dialect.
export function renderStaticFallbackReceiver(plan, { injectImport, cloneHost = cloneNode, embed = node => node }) {
  const receiver = identifier(injectImport(plan.fallback.entry, plan.fallback.hintName));
  const effects = plan.effects.map(effect => effect === plan.probe
    ? renderClaimProbe(plan.probe, { injectImport, cloneHost, embed }) : embed(cloneHost(effect)));
  return effects.length ? sequenceExpression([...effects, receiver]) : receiver;
}

// A resolved value has already chosen its base and the probe's position among
// source effects. Bindings only supply imports, source cloning and dialect slots.
export function renderResolvedStaticClaim(plan, { injectImport, cloneHost = cloneNode, embed = node => node }) {
  const effects = plan.effects.map(effect => effect === plan.probe
    ? renderClaimProbe(plan.probe, { injectImport, cloneHost, embed }) : embed(cloneHost(effect)));
  effects.push(renderProxyCollapseBase(plan.base, { injectImport, embed, carry: cloneHost, effects: plan.effects }));
  return effects.length === 1 ? effects[0] : sequenceExpression(effects);
}

// the render half of `planKeptSequenceTail`: the tail folds onto its outermost hop's own ponyfill,
// and a plan that keeps the environment PROBE wraps it in the short-circuit guard (`null == <probe>
// ? void 0 : _self`), so the test reads at most the probe hop and never dereferences past it
export function renderKeptSequenceTail(plan, { injectImport, embed = node => node }) {
  const value = identifier(injectImport(plan.pure.entry, plan.pure.hintName));
  return plan.probe ? renderShortCircuitGuard(nullFirstGuardTest(plan.probe, { embed }), value) : value;
}

// The tail the collapse did not absorb, hung back on in the source's own spelling: a
// computed hop stays computed, a named one takes the key-name spelling, and a live `?.` rides
// where the source wrote it. it hangs off the LEAF, never off a whole guard - there it would
// read the short-circuited `void 0` instead of the ponyfill
export function renderNavCollapseTail(plan, base, { cloneHost = node => node, own = node => node } = {}) {
  let built = base;
  for (const hop of plan.hops.slice(plan.collapseIdx + 1)) {
    built = own(hop.node.computed
      ? memberExpression(built, cloneHost(hop.node.property), { computed: true, optional: !!hop.liveOptional })
      : memberFromKeyName(built, hop.name, { optional: !!hop.liveOptional }));
  }
  return built;
}

// the chain continuation a hoisted narrow guard absorbs, rebuilt over the guarded value. every step
// lands PLAIN except a call, which keeps the `?.` the source wrote on it - the guard answers the
// receiver's short-circuit, the call's own is still the source's. the host nodes are cloned by the
// leg (`cloneHost`); a call's ARGUMENTS keep their own claims live. A surviving optional call
// starts a chain enclosing the entire tail, including subsequent plain steps. Its node TYPE
// alone says nothing about optionality: Babel also uses OptionalCallExpression for plain steps.
export function renderGuardedChainTail(tail, base, {
  cloneHost = node => node,
  cloneCall,
  bindTail = false,
  mintRef = null,
  onTailMember = null,
}) {
  let built = base;
  let optional = false;
  for (let index = 0; index < tail.length; index++) {
    const step = tail[index];
    if (step.type === 'CallExpression' || step.type === 'OptionalCallExpression') {
      built = cloneCall(step, built);
    } else {
      built = memberExpression(built, cloneHost(step.property), { computed: step.computed });
      if (bindTail && index === tail.length - 1 && mintRef) {
        return renderSealedMethodBind(built, { mintRef, onRead: onTailMember });
      }
    }
    optional ||= step.optional === true;
  }
  return optional ? chainExpression(built) : built;
}

// the guard TEST a resolvable base supplies (`navGuardTestBase` decides there IS one): the probe
// hop read off the ponyfilled base, with a kept root write riding ahead of it in a sequence
// (`(w = _globalThis, _self).window`) - the write is the source's own act and evaluates first
export function renderNavGuardTestBase(base, { prefix = [], injectImport }) {
  const pure = identifier(injectImport(base.basePure.entry, base.basePure.hintName));
  const root = prefix.length ? sequenceExpression([...prefix, pure]) : pure;
  return memberExpression(root, identifier(base.probeName));
}

// the RAW branch of that narrow where the read is a CALLEE: a conditional in callee position is
// invoked with `this === undefined`, so the raw arm rebinds the receiver it was read off. both
// operands arrive already embedded - the binding clones its own host nodes
export function renderBoundRawBranch(read, recv) {
  return callExpression(memberExpression(read, identifier('bind')), [recv]);
}

function emptyFunction() {
  return { type: 'FunctionExpression', id: null, params: [], body: blockStatement([]), generator: false, async: false };
}

// Binding the intrinsic call leaves the selected method's prototype, name and length unobserved.
function bindMethodCall(callable, method, receiver) {
  const call = memberExpression(callable, identifier('call'));
  return callExpression(memberExpression(call, identifier('bind')), [method, receiver]);
}

function nullishShortCircuit(test, alternate) {
  return conditionalExpression(binaryExpression('==', test, literal(null)), voidZero(), alternate);
}

// Lower any live optional links inside `objectNode` so a short-circuited inner optional
// skips the sealed final member read instead of throwing before the outer call's arguments run.
function lowerOptionalChainObject(objectNode, buildTail, { mintRef, embed }) {
  const raw = unwrapRuntimeExpr(hostSlotNode(objectNode));
  if (!raw || !receiverCarriesLiveOptional(raw)) return buildTail(embed(objectNode));
  const steps = [];
  let cur = objectNode;
  for (;;) {
    const node = unwrapRuntimeExpr(hostSlotNode(cur));
    if (!isMemberAccessNode(node) && !isCallShape(node)) break;
    const wrapped = cur.type === HOST_SLOT;
    function slot(child) { return wrapped && child.type !== HOST_SLOT ? hostSlot(child) : child; }
    steps.push({ node, slot });
    cur = slot(node.object ?? node.callee);
  }
  const guards = [];
  function guarded(value) {
    const ref = identifier(mintRef());
    guards.push(assignmentExpression('=', cloneNode(ref), value));
    return ref;
  }
  let base = embed(cur);
  while (steps.length) {
    const { node, slot } = steps.pop();
    const next = steps.at(-1);
    if (isMemberAccessNode(node) && next?.node.optional && isCallShape(next.node)) {
      // The optional method needs both the function for its guard and its original receiver.
      const object = identifier(mintRef());
      const save = assignmentExpression('=', cloneNode(object), base);
      const read = memberExpression(cloneNode(object), embed(slot(node.property)), { computed: !!node.computed });
      if (node.optional) guards.push(save);
      const method = identifier(mintRef());
      const load = assignmentExpression('=', cloneNode(method), read);
      guards.push(node.optional ? load : sequenceExpression([save, load]));
      const intrinsic = memberExpression(memberExpression(emptyFunction(), identifier('call')), identifier('call'));
      base = callExpression(intrinsic, [method, object, ...next.node.arguments.map(arg => embed(next.slot(arg)))]);
      steps.pop();
    } else {
      if (node.optional) base = guarded(base);
      base = isMemberAccessNode(node)
        ? memberExpression(base, embed(slot(node.property)), { computed: !!node.computed })
        : callExpression(base, node.arguments.map(arg => embed(slot(arg))));
    }
  }
  return guards.reduceRight((body, test) => nullishShortCircuit(test, body), buildTail(base));
}

// Preserve the final member's `this` across a parenthesized non-optional call or tag when
// the guarded alternate may itself yield nullish (where `?.m` would swallow the TypeError).
export function renderSealedMethodBind(member, { mintRef, embed = node => node, onRead = null }) {
  return lowerOptionalChainObject(member.object, receiver => {
    const objectRef = mintRef();
    const methodRef = mintRef();
    const read = memberExpression(identifier(objectRef), embed(member.property), { computed: !!member.computed });
    onRead?.(read);
    const bind = sequenceExpression([
      ...member.optional ? [] : [assignmentExpression('=', identifier(objectRef), receiver)],
      assignmentExpression('=', identifier(methodRef), read),
      conditionalExpression(
        binaryExpression('==', identifier(methodRef), literal(null)),
        identifier(methodRef),
        bindMethodCall(emptyFunction(), identifier(methodRef), identifier(objectRef)),
      ),
    ]);
    return member.optional ? nullishShortCircuit(assignmentExpression('=', identifier(objectRef), receiver), bind) : bind;
  }, { mintRef, embed });
}

// the capture a guarded narrow reads its receiver through: the memo is written first and every branch
// above it reads that ONE value. spelled here rather than by each leg, because what it wraps is either
// the bare narrow or a whole hoisted short-circuit over it
export function renderCapturedReceiver(recv, value, built) {
  return sequenceExpression([assignmentExpression('=', recv, value), built]);
}

// the runtime CTOR-IDENTITY narrow: one branch per candidate constructor, innermost-last, each
// testing the receiver against that ctor and yielding its static ponyfill; `rawBranch` is what a
// receiver matching none of them falls through to. the DECISION - which ctors are candidates and
// in what order - is the shared plan's; this spells it. `spellRecv` mints the test's receiver read
// per binding (the babel leg marks its clone handled on the way out).
// Absorbed calls keep their optional guard only in the raw branch; a dispatched instance
// fallback invokes on its receiver through the ordinary method-call canon. `cloneCall` retains
// host call metadata around the already-decided callee, arguments and optional flag. Arguments
// remain live for later transformation; only one branch executes.
// `captureReceiver`, where the plan has one, is the receiver VALUE the branches read through: the
// memo is written first and the whole narrow rides inside that sequence.
// every branch is spelled by EITHER a pure entry or a name, and that is the plan's own invariant:
// `planGuardedStaticNarrow` builds candidates only from truthy names, so neither slot is ever
// empty here. a branch carrying neither would mint a nameless identifier and print `undefined`
// A scalar destructure default tests the raw read once; its source stays claim-live through `embed`.
export function renderCtorIdentityNarrow(plan, rawBranch, {
  injectImport,
  spellRecv,
  captureReceiver = null,
  call = null,
  cloneCall = (_source, callee, args, optional) => callExpression(callee, args, { optional }),
  mintRef,
  mintTailRef = mintRef,
  onTailMember = null,
  embed = node => node,
  ctx = null,
}) {
  if (plan.missingKey) {
    const { entry, hintName } = plan.selectedWriter?.constructorPure ?? plan.staticPure;
    const receiver = spellRecv();
    if (plan.realm || plan.selectedWriter?.receiverInitial && hostSlotNode(receiver).type === 'Identifier') {
      let test = plan.selectedWriter
        && missingStaticTest(plan.missingKey, cloneNode(receiver), plan.selectedWriter, injectImport, plan.servesMissingOwner);
      if (plan.realm) {
        const original = binaryExpression('===', cloneNode(plan.realm), identifier(injectImport('global-this', 'globalThis')));
        test = test ? logicalExpression('&&', original, test) : original;
      }
      const imported = identifier(injectImport(entry, hintName));
      return conditionalExpression(
        test,
        plan.selectedWriter?.constructorPure ? memberFromKeyName(imported, plan.missingKey) : imported,
        plan.realm ? rawBranch : memberFromKeyName(receiver, plan.missingKey),
      );
    }
    const selection = renderInheritedFallbackReceiver(
      {
        key: plan.missingKey,
        inheritedFallbackOwner: receiver,
        selectedWriter: plan.selectedWriter,
        borrowedStatic: plan.borrowedStatic,
        ownStaticFallback: plan.ownStaticFallback,
      },
      receiver,
      identifier(injectImport(entry, hintName)),
      false,
      { mintRef, injectImport },
    );
    return selection.value ?? memberExpression(selection.object, identifier(plan.missingKey));
  }
  const sharedCall = call && !plan.importedReceiverRead && !call.optional && !plan.hoisted && !captureReceiver && !plan.sealedCall
    && isReusableReceiver(plan.recvIdent, { interveningEffects: true, ctx })
    // Passing this constructor as an argument makes a later pass import its whole family.
    && plan.branches.every(branch => !hasInheritedConstructorFamily(branch.ctorName));
  function invoke(callee, raw, receiver = null) {
    if (!call || sharedCall) return callee;
    const optional = raw && !!call.optional;
    const args = call.arguments.map(argument => embed(argument, 'argument'));
    let built = receiver ? renderMethodCall(planMethodCall({
      receiver,
      prepared: true,
      optional,
      args,
      ctx,
    }), { lookup: callee, chain: false }) : cloneCall(call, callee, args, optional);
    if (plan.branchTail) built = renderGuardedChainTail(plan.chainTail, built, {
      cloneHost: node => embed(node, 'continuation'),
      cloneCall: (step, base) => cloneCall(step, base, step.arguments.map(argument => embed(argument, 'argument')), !!step.optional),
      bindTail: !!plan.bindTail,
      mintRef: mintTailRef,
      onTailMember,
    });
    if (optional && !(plan.branchTail && plan.bindTail && mintTailRef)) built = chainExpression(built);
    return plan.branchTail && plan.deleteHost ? unaryExpression('delete', built) : built;
  }
  // The capture evaluates the receiver first. Replay the folded key once before either method lookup.
  const keyEffects = plan.guardedKeyEffects;
  // The source already identifies the realm. Reading it preserves an uninitialized
  // import; loading another realm entry just to compare constructors would initialize it.
  if (plan.importedReceiverRead) {
    const { entry, hintName } = plan.staticPure;
    const value = invoke(identifier(injectImport(entry, hintName)), false);
    const effects = (keyEffects ?? []).map(effect => embed(effect));
    if (!plan.hoistInsideCapture) {
      let receiver = captureReceiver ?? spellRecv();
      if (plan.importedReceiverRead === 'coerce') {
        // Get the binding before the key (TDZ), but reject an undefined default after the key.
        if (effects.length) {
          effects.unshift(assignmentExpression('=', spellRecv(), receiver));
          receiver = spellRecv();
        }
        effects.push(assignmentExpression('=', objectPattern([]), receiver));
      } else effects.unshift(receiver);
    }
    return effects.length ? sequenceExpression([...effects, value]) : value;
  }
  if (keyEffects?.length) rawBranch = memberFromKeyName(spellRecv(), plan.key);
  let rawThis = null;
  if (plan.instanceFallback?.kind === 'instance') {
    const pure = plan.instanceFallback;
    const lookup = renderInstanceLookup(pure.entry, pure.hintName, plan.path, plan.adapter, injectImport, plan.key);
    rawBranch = callExpression(lookup, [spellRecv()]);
    // an absorbed call invokes the dispatched method through `.call`, as the ordinary dispatch does: bound
    // first, any value but a function would throw ahead of the arguments, and an absorbed `?.()` would test
    // the bound function instead of the method
    if (plan.callInBranches) rawThis = spellRecv();
  }
  function wrapRawCallee(callee) {
    if (!plan.isCallee || plan.callInBranches) return callee;
    if (plan.tagSubstitutions) {
      // Bind call, not the tag itself. A non-callable tag still evaluates its substitutions.
      const method = plan.branches[0].staticPure;
      const callable = staticMethodType(plan.ctorName, plan.key)
        ? identifier(injectImport(method.entry, method.hintName))
        : arrowFunctionExpression([], blockStatement([]));
      return bindMethodCall(callable, callee, spellRecv());
    }
    return renderBoundRawBranch(callee, spellRecv());
  }
  function wrapDefaultGuard(expr, refName = null) {
    if (!plan.destructureDefault) return expr;
    const reuse = Boolean(refName && expr.type === 'Identifier' && expr.name === refName);
    const ref = refName ?? mintRef();
    return renderInstanceDefaultGuard({
      assignedRef: reuse ? null : identifier(ref),
      call: expr,
      reread: identifier(ref),
      defaultValue: embed(plan.destructureDefault.value),
      defaultName: plan.destructureDefault.name,
    });
  }
  const fallback = wrapDefaultGuard(invoke(wrapRawCallee(rawBranch), true, rawThis));
  let sharedCallableName = null;
  const guard = plan.branches.reduceRight((alternate, branch) => {
    const matches = binaryExpression('===', spellRecv(), branch.ctorRealmPure
      ? memberExpression(identifier(injectImport(branch.ctorRealmPure.entry, branch.ctorRealmPure.hintName)), identifier(branch.ctorName))
      : identifier(branch.ctorPure ? injectImport(branch.ctorPure.entry, branch.ctorPure.hintName) : branch.ctorName));
    const writer = branch.missing?.receiverWriter ?? branch.missing;
    const intrinsic = !branch.ctorPure && !writer?.classHeritage && writer?.receiverInitial;
    const method = identifier(injectImport(branch.staticPure.entry, branch.staticPure.hintName));
    sharedCallableName = method.name;
    const methodWriter = intrinsic ? branch.missing.method : branch.missing;
    if (methodWriter?.initial && !methodWriter.callee && !methodWriter.receiverWriter) {
      const matchTest = intrinsic ? missingStaticTest(plan.key, spellRecv(), { receiverInitial: intrinsic }, injectImport) : matches;
      const { original, beforeRead, current } = methodWriter.initial(injectImport, !mintRef);
      const methodRefName = current ?? mintRef();
      const read = assignmentExpression('=', identifier(methodRefName), memberFromKeyName(spellRecv(), plan.key));
      let same = binaryExpression('===', read, original);
      if (methodWriter.flag) same = logicalExpression('&&', same, unaryExpression('!', identifier(methodWriter.flag(injectImport))));
      if (beforeRead) same = sequenceExpression([beforeRead, same]);
      const missThis = plan.callInBranches ? spellRecv() : rawThis;
      const miss = wrapDefaultGuard(invoke(wrapRawCallee(identifier(methodRefName)), true, missThis), methodRefName);
      return conditionalExpression(matchTest, conditionalExpression(same, invoke(method, false), miss), alternate);
    }
    let test;
    if (intrinsic) {
      // A saved native receiver keeps its original identity when the global changes again.
      // A separate store to its method still owns the property read.
      const receiverWriter = { receiverInitial: intrinsic };
      const missing = branch.missing.method ? { receiverWriter, method: branch.missing.method } : receiverWriter;
      test = missingStaticTest(plan.key, spellRecv(), missing, injectImport);
    } else if (branch.missing) {
      test = logicalExpression('&&', matches, missingStaticTest(plan.key, spellRecv(), branch.missing, injectImport));
    } else test = matches;
    return conditionalExpression(test, invoke(method, false), alternate);
  }, fallback);
  const keyed = keyEffects?.length ? sequenceExpression([...keyEffects.map(effect => embed(effect)), guard]) : guard;
  if (sharedCall) {
    // Borrow call from the imported method when possible. A static value such as Symbol.iterator
    // cannot supply it; a fresh function still lets both branches evaluate their arguments first.
    const callable = staticMethodType(plan.ctorName, plan.key)
      ? identifier(sharedCallableName) : arrowFunctionExpression([], blockStatement([]));
    const invokeMethod = memberExpression(callable, identifier('call'));
    return cloneCall(
      call,
      memberExpression(invokeMethod, identifier('call')),
      [keyed, spellRecv(), ...call.arguments.map(arg => embed(arg, 'argument'))],
      false,
    );
  }
  return captureReceiver ? renderCapturedReceiver(spellRecv(), captureReceiver, keyed) : keyed;
}

// A destructure lookup over an injected binding declares its receiver when it is built, never by searching its output.
// `product` is optional, belongs to one value() call and is consumed before cloning or host conversion.
// Its call owns arguments[0]: moving the call or replacing that child keeps the slot live. A cloned
// value needs a fresh product; absent metadata carries no receiver role, even for a lookalike call.
export function renderDestructureDispatch(callee, receiver, product = null) {
  const call = callExpression(callee, [receiver]);
  if (product) product.receiver = call;
  return call;
}

// Only a member's object consumes the comma result as a receiver value. A callee,
// tag, delete or typeof operand can still need the comma to discard the Reference.
export function renderSubstitutedSequenceReceiver(path, value, ctx, inheritComments = null) {
  const run = sequenceTailRunAbove(path);
  if (!run?.prefixes.length) return { target: path, value };
  for (let at = path; at !== run.top; at = at.parentPath) {
    const holder = at.parentPath.node;
    if (holder.type === 'SequenceExpression') {
      const kept = [value];
      for (let i = holder.expressions.length - 2; i >= 0; i--) {
        const operand = holder.expressions[i];
        if (observablePrefixOperand(operand, ctx)) kept.push(operand);
        else inheritComments?.(kept.at(-1), operand);
      }
      if (kept.length > 1) value = { ...holder, expressions: kept.toReversed() };
      else inheritComments?.(value, holder);
    } else value = { ...holder, expression: value };
  }
  return { target: run.top, value, keptGuard: run.member.optional && nestedSequenceValueSpelling(run.member.object) };
}

// One lifted initializer expression keeps only observable work, or no expression at all.
// Without scope, the conservative trim can retain a quiet final value; drop that value
// before embedding. Native source nodes are embedded only after the effect decision.
export function renderLiftedPrefix(prefix, ctx = null, embed = null) {
  const kept = ctx ? observablePrefixElements(prefix, ctx) : dropDeadSequenceElements(prefix);
  if (!kept.length) return null;
  const lifted = sequenceExpression(kept);
  if (!ctx && !mayHaveSideEffects(lifted)) return null;
  return embed ? sequenceExpression(kept.map(embed)) : lifted;
}

// A mirrored branch keeps the original probe and fallback around the completed value.
// The binding supplies live native nodes, after recovering the target and its own probe.
export function renderMirrorTarget(value, { nullTestOn, keepArm }, embed = node => node) {
  return nullTestOn ? conditionalExpression(nullGuardTest(nullTestOn, { embed }), embed(keepArm), embed(value)) : embed(value);
}

// Apply an already-placed initializer prefix at the producer's receiver slot, including under a
// default guard. With no declared slot it precedes the value. The caller owns placement and supplies
// live, embedded effects; this operation neither searches the tree nor follows source spelling.
export function renderDestructurePrefix(value, prefix, receiver = null) {
  if (!prefix.length) return value;
  if (!receiver) return sequenceExpression([...prefix, value]);
  receiver.arguments[0] = sequenceExpression([...prefix, receiver.arguments[0]]);
  return value;
}

// Apply a partial flat assignment in source order. The first served write captures the
// receiver; native slots before a served key execute there, and the remaining pattern
// reuses that capture. A final served key can simply follow the native residual.
export function renderResidualProbeWrites(sourceProps, pattern, init, writes, {
  mintRef,
  embed = node => node,
  toHost = node => node,
}) {
  const remaining = new Set(pattern.properties);
  if (!remaining.size || sourceProps.some(prop => !remaining.has(prop)
    && (!writes.has(prop) || typeof propertyKeyName(prop) !== 'string'))) return null;
  let ref = null;
  let leading = 0;
  for (const prop of sourceProps.slice(0, -1)) {
    if (remaining.has(prop)) {
      leading++;
      continue;
    }
    if (ref && !leading) continue;
    const write = writes.get(prop);
    const first = !ref;
    ref ??= mintRef();
    const object = first ? assignmentExpression('=', identifier(ref.name), embed(init)) : identifier(ref.name);
    const slots = pattern.properties.splice(0, leading).map(embed);
    let read = assignmentExpression('=', objectPattern(slots), object);
    if (first) {
      const key = propertyKeyName(prop);
      read = renderAliasHeldProbeRead({ key, computed: !isValidIdentifierName(key) }, read);
    }
    write.right = toHost(sequenceExpression([read, embed(write.right)]));
    leading = 0;
  }
  return ref;
}

// A consumed header's source plan owns its effects and memo landing. A re-anchored
// pattern takes the planned prefix in its value; otherwise the remaining read gets a
// leading sink. The binding supplies native embedding and memo rendering.
export function renderForInitSink(plan, { init, value = null, prefix = [], receiver = null, renderMemo, embed = node => node }) {
  const effects = plan.effects?.map(embed);
  if (plan.placement === 'value' || plan.placement === 'none') {
    return { sink: null, value: sequenceExpression([
      ...prefix.map(embed),
      renderDestructurePrefix(embed(value), effects, receiver),
    ]) };
  }
  const memo = !effects && renderMemo(plan.memo);
  const residualPrefix = plan.residualPrefix && !memo
    ? effects ?? peelNestedSequenceExpressions(init).prefix.map(embed) : [];
  const slot = effects ? effects.length ? sequenceExpression(effects) : null : memo ?? embed(init);
  const sink = residualPrefix.length ? null : slot;
  return {
    sink: sink ? sequenceExpression([...prefix.map(embed), sink]) : null,
    value: sink ? embed(value) : sequenceExpression([...prefix.map(embed), ...residualPrefix, embed(value)]),
  };
}

// the `(ref = <dispatcher call>) === void 0 ? <default> : ref` guard for an instance
// extraction carrying a user default: the dispatcher may return undefined on a foreign
// receiver (its own-property read), so the default stays LIVE - polyfill-always-wins covers
// only always-defined static/global bindings. every operand arrives ALREADY embedded (the
// leg clones and wraps its host nodes); this spells the ONE guard shape both legs print
export function renderInstanceDefaultGuard({ assignedRef, call, defaultValue, reread, defaultName = null }) {
  const source = unwrapRuntimeExpr(hostSlotNode(defaultValue));
  // Moving an anonymous default into a conditional must preserve the binding's inferred name.
  if (defaultName && (source?.type === 'ArrowFunctionExpression'
    || ((source?.type === 'FunctionExpression' || source?.type === 'ClassExpression') && !source.id))) {
    defaultValue = memberExpression(objectExpression([
      objectProperty(literal(defaultName), defaultValue, { computed: synthKeyMustBeComputed(literal(defaultName)) }),
    ]), literal(defaultName), { computed: true });
  }
  return conditionalExpression(
    binaryExpression('===', assignedRef ? assignmentExpression('=', assignedRef, call) : call, voidZero()),
    defaultValue,
    reread,
  );
}

// Render the overwrite's chosen fallback. The source pattern is borrowed until render,
// so a child claim may replace its right side; a retained binding never replays that side.
// Its fresh reference owns no source comments: those remain on the retained pattern.
// The host's guard adapter only supplies source/comment ownership for the embedded default.
export function renderAssignmentOverwrite({ fallback, target }, {
  call,
  ref,
  embed,
  defaultGuard = renderInstanceDefaultGuard,
}) {
  if (!fallback) return call;
  return defaultGuard({
    assignedRef: cloneNode(ref),
    call,
    defaultValue: fallback.pattern ? embed(fallback.pattern.right) : identifier(fallback.binding),
    defaultPattern: fallback.pattern,
    defaultName: target.name ?? null,
    reread: cloneNode(ref),
  });
}

// A sole computed-key extraction evaluates the initializer before the key runs. The
// dispatch owns the single property read; keeping a sentinel would read that slot twice.
// A receiver nothing reads takes no binding: it arrives as `discarded`, what discarding
// it runs, spelled ahead of the keys (`keyedReadDiscardedReceiver`).
// Both bindings pass embedded source nodes and their already-built default guard.
export function renderKeyedDestructureRead({
  receiverName,
  receiver,
  binding,
  keys,
  read,
  storeReceiver = false,
  proven = false,
  reuseReceiver = false,
  discarded = null,
}) {
  const lead = [...discarded ?? [], ...keys];
  const keyed = lead.length ? sequenceExpression([...lead, read]) : read;
  const value = proven ? keyed : conditionalExpression(
    nullFirstGuardTest(identifier(receiverName)),
    memberExpression(identifier(receiverName), literal(''), { computed: true }),
    keyed,
  );
  return [
    ...reuseReceiver || storeReceiver || discarded ? [] : [variableDeclarator(identifier(receiverName), receiver)],
    variableDeclarator(binding, storeReceiver
      ? sequenceExpression([assignmentExpression('=', identifier(receiverName), receiver), value]) : value),
  ];
}

// Render a captured element's outer hops around its ordered leaf reads. Each hop is
// read once; surrounding native fragments retain their source order. The host supplies
// source embedding, local names and the already-planned leaf render.
export function renderPositionalDestructurePlan(plan, { kind, refName, mintRef, embed, renderLeaf }) {
  const { keys, outer, memoizeHop } = plan.positional;
  const hopName = memoizeHop ? mintRef() : null;
  const leading = [];
  const trailing = [];
  let receiver = keys.reduce(memberFromKeyName, identifier(refName));
  if (hopName && outer.some(level => level.before.length || level.after.length)) {
    let root = refName;
    for (const [index, level] of outer.entries()) {
      if (level.before.length) leading.push(variableDeclaration(kind, [variableDeclarator(
        objectPattern(level.before.map(embed)),
        identifier(root),
      )]));
      const next = index === outer.length - 1 ? hopName : mintRef();
      leading.push(variableDeclaration(kind, [variableDeclarator(identifier(next), memberFromKeyName(identifier(root), keys[index]))]));
      if (level.after.length) trailing.unshift(variableDeclaration(kind, [variableDeclarator(
        objectPattern(level.after.map(embed)),
        identifier(root),
      )]));
      root = next;
    }
  } else if (hopName) leading.push(variableDeclaration(kind, [variableDeclarator(identifier(hopName), receiver)]));
  if (hopName) receiver = identifier(hopName);
  return { leading, body: renderLeaf(receiver), trailing };
}

// Ordered destructure writes share one assignment sequence in both bindings. A detached
// guard keeps its native residual on the planned side; a value host yields the captured RHS.
// Values and residuals are already embedded by the host, while binding names are scalar targets.
export function renderDestructureAssignments(reads, { residual = null, detach = null, receiver = null } = {}) {
  const writes = reads.map(({ name, value }) => assignmentExpression('=', identifier(name), value));
  if (residual) writes.splice(detach === 'after' ? 0 : writes.length, 0, residual);
  if (receiver) writes.push(receiver);
  return sequenceExpression(writes);
}

// A split source declaration keeps its exports; private captures call this without the wrap.
// The statement may be a host slot, so no source subtree is rebuilt or inspected here.
export function exportDeclaration(statement, exported) {
  return exported
    ? { type: 'ExportNamedDeclaration', declaration: statement, specifiers: [], source: null, attributes: [] }
    : statement;
}

// Keep the reads in lexical order in one export. An own data slot reinstates
// pattern levels removed by a split, so the lowerer still sees the source
// binding order. No source key, iterator, getter or default is evaluated twice.
function renderNamespacePatternGroup(statements, group, owners, embed, convert) {
  const { kind, depths } = group;
  const temps = [];
  const items = [];
  let effects = [];
  for (const statement of statements) {
    if (statement.type === 'ExpressionStatement') {
      effects.push(embed(statement.expression));
      continue;
    }
    const exported = statement.type === 'ExportNamedDeclaration';
    for (const item of (exported ? statement.declaration : statement).declarations) {
      let gap;
      if (exported) namespaceBindingDepths(item.id, ({ name }, depth) => {
        if (depths.has(name)) gap = depths.get(name) - depth;
      });
      if (gap !== undefined || namespaceEmptyOwner(owners, item.id) === group) {
        if (!item.init && effects.length) {
          items.push({ item: { id: objectPattern([]) }, init: sequenceExpression([...effects, objectExpression([])]) });
          effects = [];
        }
        if (item.init) effects.push(embed(item.init));
        items.push({ item, gap, init: effects.length > 1 ? sequenceExpression(effects) : effects[0] });
        effects = [];
      } else {
        walkPatternIdentifiers(item.id, id => temps.push(markGeneratedMemoDeclarator(variableDeclarator(identifier(id.name)))));
        if (item.init) effects.push(assignmentExpression('=', embed(item.id), embed(item.init)));
      }
    }
  }
  // When scalar reads are already in publication order, only the final one
  // needs a pattern to keep the whole export deferred on Babel.
  const bindings = items.filter(({ gap }) => gap !== undefined);
  const ordered = bindings.every(({ item, gap }, index) => item.id.type === 'Identifier'
    && (!index || bindings[index - 1].gap <= gap));
  const minimum = bindings.reduce((min, { gap }) => Math.min(min, gap), Infinity);
  const extra = bindings.some(({ gap }) => gap === minimum + 1) ? 2 : 0;
  const declarations = items.map(({ item, init, gap }, index) => {
    let id = embed(item.id);
    const padding = kind !== 'const' || gap === undefined ? 0 : ordered
      ? bindings.length === items.length && index === items.length - 1 ? 2 : 0 : gap - minimum + extra;
    for (let left = padding; left > 0;) {
      const odd = left % 2 === 1;
      // NamedEvaluation must still use the original name for an anonymous initializer.
      const key = left === padding ? item.id.name : null;
      const computed = key === '__proto__';
      function slot() { return computed ? literal(key) : identifier(key || 'value'); }
      if (odd) {
        // A scalar may really be undefined; its inert default preserves that value.
        id = assignmentPattern(id, voidZero());
      }
      const binding = objectProperty(slot(), id, { computed });
      binding.shorthand = !!key && !computed;
      id = objectPattern([binding]);
      init = objectExpression([objectProperty(slot(), init, { computed })]);
      left -= odd ? 3 : 2;
    }
    return variableDeclarator(id, init);
  });
  if (effects.length) declarations.push(variableDeclarator(objectPattern([]), sequenceExpression([...effects, objectExpression([])])));
  const output = exportDeclaration(variableDeclaration(kind, declarations), true);
  return [...temps.length ? [convert(variableDeclaration('let', temps))] : [], convert(output)];
}

function namespaceEmptyOwner(owners, id) {
  return id.type === 'Identifier' ? null : owners.get(id) ?? owners.get(nodePositionKey(id));
}

// Babel and tsc publish namespace properties at different points in a destructuring.
// Group each original declaration separately and leave its publication order to the lowerer.
export function restoreNamespacePatternExports(program, embed = node => node, convert = node => node) {
  let changed = false;
  for (const [block, owners] of takeNamespacePatterns(program)) {
    const { body } = block;
    const ranges = new Map();
    for (const [index, statement] of body.entries()) {
      const exported = statement.type === 'ExportNamedDeclaration';
      const declarations = (exported ? statement.declaration : statement)?.declarations;
      if (!declarations) continue;
      function include(owner) {
        if (!owner) return;
        const range = ranges.get(owner);
        if (range) range.end = index;
        else ranges.set(owner, { start: index, end: index });
      }
      for (const { id } of declarations) {
        include(namespaceEmptyOwner(owners, id));
        if (exported) walkPatternIdentifiers(id, binding => include(
          owners.get(binding.name) ?? owners.get(binding) ?? owners.get(nodePositionKey(binding)),
        ));
      }
    }
    const output = [];
    let cursor = 0;
    for (const [group, { start, end }] of ranges) {
      if (start === end && body[start].type === 'ExportNamedDeclaration') {
        const { declarations } = body[start].declaration;
        if (declarations.length === 1 && declarations[0].id.type === 'Identifier') continue;
        let same = true;
        for (const item of declarations) namespaceBindingDepths(item.id, ({ name }, depth) => {
          if (group.depths.get(name) !== depth) same = false;
        });
        if (same) continue;
      }
      output.push(body.slice(cursor, start), renderNamespacePatternGroup(body.slice(start, end + 1), group, owners, embed, convert));
      cursor = end + 1;
    }
    if (cursor) {
      output.push(body.slice(cursor));
      block.body = output.flat();
      changed = true;
    }
  }
  return changed;
}

// Ordered declaration slots, also usable directly in a for-init head. Existing native
// declarators retain identity; read pairs build only their shell. A receiver capture precedes
// the reads and residual, whose position is already decided by the source plan.
export function renderDestructureDeclarators(reads, {
  capture = null,
  residual = null,
  residualAt = reads.length,
  embed = node => node,
} = {}) {
  const declarations = capture ? [variableDeclarator(embed(capture.id), embed(capture.init))] : [];
  for (let index = 0; index <= reads.length; index++) {
    if (residual && index === residualAt) declarations.push(embed(residual));
    if (index === reads.length) break;
    const read = reads[index];
    declarations.push(read.type === 'VariableDeclarator' ? embed(read)
      : variableDeclarator(embed(read.id), read.init ? embed(read.init) : null));
  }
  return declarations;
}

// Native pattern segments alternate with their already-decided extracted reads. Properties
// retain source identity; each residual gets its own receiver clone. This works for a whole
// deferred group and for the tail of an incremental split after a single live default.
export function renderDestructureKeySegments(segments, receiver, { read = null, embed = node => node, cloneSource = cloneNode } = {}) {
  return segments.flatMap(segment => [
    variableDeclarator(objectPattern(segment.properties.map(embed)), embed(cloneSource(receiver))),
    ...segment.claim && read ? renderDestructureDeclarators([read(segment.claim)], { embed }) : [],
  ]);
}

// Compose destructure statements from their ordered reads and residual slot. Declaration
// reads are native declarators or id/init pairs (or a group that must stay joined);
// assignment reads carry id/init pairs. A decorated read uses an explicit statement slot.
// Prefix effects precede the capture, which stays private even
// in an export. The residual keeps its planned position, including before the first read.
// `embed` carries native nodes without cloning them implicitly: the binding owns source
// identity, spans and live paths. No host insertion, pattern pruning or source query runs here.
export function renderDestructureStatements(reads, {
  kind = null,
  exported = false,
  prefix = [],
  capture = null,
  residual = null,
  residualAt = reads.length,
  embed = node => node,
} = {}) {
  const statements = prefix.map(node => expressionStatement(embed(node)));
  if (capture) statements.push(variableDeclaration(capture.kind ?? 'const', [
    variableDeclarator(identifier(capture.name), embed(capture.value)),
  ]));
  for (let index = 0; index <= reads.length; index++) {
    if (residual && index === residualAt) statements.push(embed(residual));
    if (index === reads.length) break;
    const read = reads[index];
    statements.push(read.statement ? embed(read.statement) : kind
      ? exportDeclaration(variableDeclaration(kind, renderDestructureDeclarators(Array.isArray(read) ? read : [read], { embed })), exported)
      : expressionStatement(assignmentExpression('=', embed(read.id), embed(read.init))));
  }
  return statements;
}
