// A file-level mutation trigger does not make every local write a scoped-analysis candidate.
// Compare the indexed pass with the unrestricted collector, including all recorded keys.
import { adapters, createChecker, resolvePure } from './harness.mjs';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import {
  aliasSpanDominatesUse,
  collectFileCensus,
  invalidateScopeVarIndex,
  noReassignmentReachesUsage,
  syntheticNodeAncestry,
  useOutrunsWrite,
  withOverlappingWriteScans,
  withTraversalCaches,
  writeOutrunsUse,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import {
  beginMutationPrePass,
  escapedCtorReferencesReducer,
  mutationShapesReducer,
  mutationSiteVisitors,
  mutatorInstalledValues,
} from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { checkDeep, checkTruthy, finish } = createChecker('mutation-site-candidates', {
  tsc: 'Runtime wrappers deliberately surround dynamic write targets and opaque values.',
});

function collect(parser, source, indexed, sourceType = 'module', plugins = [], prepare = null) {
  const program = parser.parseAndScope(source, sourceType, plugins);
  prepare?.(program);
  const census = collectFileCensus(program.node, [mutationShapesReducer(null, indexed)]);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    resolvePure,
    collectBindingReferences: parser.makeResolver().collectBindingReferences,
  });
  const { getBinding } = adapter;
  let lookups = 0;
  let keyQueries = 0;
  let bufferLookups = 0;
  adapter.getBinding = function (...args) {
    lookups++;
    if (args[0].name === 'buffer') bufferLookups++;
    return getBinding.apply(this, args);
  };
  const { mutated, handleSite, finalize } = beginMutationPrePass({
    rootNode: program.node,
    adapter,
    census,
    resolveStaticKey(node) {
      if (node.type === 'MemberExpression' && node.property.name === 'unknownKey') keyQueries++;
      return null;
    },
  });
  if (handleSite) withOverlappingWriteScans(() => program.traverse(mutationSiteVisitors(
    handleSite,
    census.needsMemberMutationVisitor !== false,
    parser.name === 'babel',
  )));
  finalize?.();
  return { keys: [...mutated], lookups, keyQueries, bufferLookups };
}

const rows = [
  ['fresh receiver', 'let H = new Int32Array(1); H[0] = replacement; H = new Int32Array(2); H[1] = replacement;'],
  ['constructor return', 'function Factory() { return Array; } const H = new Factory(); H.from = replacement;'],
  ['realm parameter patches a prototype', 'function set(g) { g.String.prototype.at = patch; } set(globalThis);'],
  ['invoked mutator spreads saved operands', 'const args = [Object, "groupBy", patch]; Reflect.set.call(null, ...args);'],
  ['tag replaces a writer', 'const w = { put(C) { C.from = patch; }, swap() { this.put = () => 0; } }; w.swap``; w.put(Array);'],
  ['assigned slot excludes the previous owner', 'const b = { C: Object }; Object.assign(b, { C: {} }); b.C.groupBy = patch;'],
  ['inert name with free twin', 'function local() { const H = new Int32Array(1); } H.from = replacement;'],
  ['inert name with imported twin', 'import H from "@core-js/pure/actual/map"; function local() { const H = new Int32Array(1); } H.groupBy = replacement;'],
  ['inert alias with live write', 'let H = new Int32Array(1); H = Array; H.from = replacement;'],
  ['inert alias with class twin', 'function local() { const H = new Int32Array(1); } class H extends Map {} H.groupBy = replacement;'],
  ['inert alias with container twin', 'function local() { const H = new Int32Array(1); } const H = { C: Array }; H.C.from = replacement;'],
  ['inert alias with default twin', 'function local() { const H = new Int32Array(1); } function f(H = Array) { H.from = replacement; }'],
  ['read skipped callee', 'function get() { let C; C = Array; return C; } get().from = replacement;'],
  ['read skipped conditional callee', 'function get() { let C = Array; if (flag) C = Map; return C; } get().from = replacement;'],
  ['nested live function', 'function outer(local) { local.x = 1; function middle() { return () => { Array.from = replacement; }; } }'],
  ['nested key write', 'function outer() { class C { [Array.from = replacement]() {} } }'],
  ['sibling local functions', 'function local(value) { value.x = 1; } function live() { Array.from = replacement; }'],
  ['decorated parameter write', 'class C { method(@decorate(Array.from = replacement) parameter) {} }', 'module', ['decorators-legacy']],
  ['receiver-only deopt', 'let box = Array; box[unknown].from = replacement;'],
  ['logical receiver-only deopt', 'let box = Array; box[unknown][keyHolder.unknownKey] ||= replacement;'],
  ['direct', 'Array.from = replacement;'],
  ['late alias', 'function write() { C.from = replacement; } const C = Array; write();'],
  ['reassigned alias', 'let C = Array; if (unknown) C = Map; C.from = replacement;'],
  ['parameter', 'function write(C) { C.from = replacement; }'],
  ['defaulted parameter', 'function write(C = Array) { C.from = replacement; }'],
  ['pattern parameter', 'function write({ C = Array } = {}) { C.from = replacement; }'],
  ['shadow', 'function write(Array) { Array.from = replacement; }'],
  ['late local', 'function write() { C.from = replacement; var C = Array; }'],
  ['realm alias', 'const realm = globalThis; realm.Array.from = replacement;'],
  ['container', 'const holder = { C: Array }; holder.C.from = replacement;'],
  ['array', 'const holder = [Array]; holder[0].from = replacement;'],
  ['selected container', 'const holder = flag ? { C: Array } : { C: Map }; holder.C.from = replacement;'],
  ['nested container', 'const holder = { child: { C: Array } }; holder.child.C.from = replacement;'],
  ['later container store', 'const holder = {}; holder.C = Array; holder.C.from = replacement;'],
  ['data container', 'const holder = {}; holder.value = 1;'],
  ['free lowercase', 'document.title = replacement; process.exitCode = 1;'],
  ['free namesake', 'function other(document) {} document.title = replacement;'],
  ['local lowercase', 'const doc = document; doc.title = replacement;'],
  ['bare slots', 'Promise = replacement; [Map] = source; ({ C: Set } = source);'],
  ['identity slots', 'Promise = self.Promise; self = replacement;'],
  ['restored realm through a parameter', 'const old = Error; globalThis.Error = class {}; function put(g) { g.Error = old; } put(globalThis); Error.isError = f;'],
  [
    'imported realm through a parameter',
    'import g from "@core-js/pure/actual/global-this"; const old = Error; g.Error = class {};'
    + ' function put(target) { target.Error = old; } put(g); Error.isError = f;',
  ],
  ['identity pattern', '({ Promise, Map } = self); self = replacement;'],
  ['updates', 'Array.from++; ++Array.from; Promise++;'],
  ['delete', 'delete Array.from; delete globalThis.Map;'],
  ['for heads', 'for (Array.from of values) {} for (Map.groupBy in values) {}'],
  ['pattern heads', 'for ([Array.from] of values) {} for ({ a: Map.groupBy } of values) {}'],
  ['iterated constructors', 'for (const C of [Array, Map]) C.from = replacement;'],
  ['iterated lowercase constructors', 'for (const c of [Array, Map]) c.from = replacement;'],
  ['iterated lowercase logical write', 'for (let c of [Array, Map]) c.from ||= replacement;'],
  ['iterated lowercase delete', 'for (var c of [Array, Map]) delete c.from;'],
  ['indexed constructors', 'for (var i = 0, items = [Array, Map]; i < items.length; i++) { const c = items[i]; c.from = replacement; }'],
  ['iterated containers', 'for (const { C } of [{ C: Array }, { C: Map }]) C.from = replacement;'],
  ['iterated alias', 'const values = [Array, Map]; for (const C of values) C.from = replacement;'],
  ['caught constructor', 'try { throw Array; } catch (C) { C.from = replacement; }'],
  ['late binding write', 'function write() { C.from = replacement; } let C; C = Array; write();'],
  ['pattern leaves', '({ a: [Array.from = replacement], ...globalThis.rest } = source);'],
  ['nested default', '([local = (Array.from = replacement)] = source);'],
  ['computed key', 'const key = "from"; Array[key] = replacement;'],
  ['effectful key', 'Array[effect(), "from"] = replacement;'],
  ['opaque key', 'Array[key] = replacement;'],
  ['wrapped write', '((Array.from as any)) = replacement;'],
  ['wrapped update', '((Array.from as any))++; delete ((Array.from as any));'],
  ['wrapped head', 'for ((Array.from as any) of values) {}'],
  ['direct mutator', 'Object.defineProperty(Array, "from", { value: replacement });'],
  ['detached mutator', '(0, Object.assign)(Array, { from: replacement });'],
  ['aliased mutator', 'const dp = Object.defineProperty; dp(Array, "from", { value: replacement });'],
  ['pattern mutator', 'const { defineProperty: dp } = Object; dp(Array, "from", { value: replacement });'],
  ['computed mutator', 'const key = "defineProperty"; Object[key](Array, "from", { value: replacement });'],
  ['optional mutator', 'Object?.defineProperty?.(Array, "from", { value: replacement });'],
  ['opaque mutator', 'Object[key](Array, "from", replacement, Map);'],
  ['reflect receiver', 'Reflect.set(holder, "from", replacement, Array);'],
  ['imported mutator', 'import dp from "@core-js/pure/actual/object/define-property"; dp(Array, "from", { value: replacement });'],
  ['imported receiver', 'import ctor from "@core-js/pure/actual/map"; ctor.groupBy = replacement;'],
  ['returned receiver', 'function get() { return Array; } get().from = replacement;'],
  ['forwarded receiver', '(value => value)(Array).from = replacement;'],
  ['returned container', 'function get() { return { C: Array }; } get().C.from = replacement;'],
  ['class sites', 'class C { static x = (Array.from = replacement); method(x = (Map.groupBy = replacement)) {} }'],
  ['catch shadow', 'try { Array.from = replacement; } catch (Array) { Array.from = other; }'],
  ['method key outside parameters', 'class C { [process.exitCode = 1](process) {} }'],
  ['object key outside parameters', 'const object = { [process.exitCode = 1](process) {} };'],
  ['parameter outside body var', 'function f(value = (process.exitCode = 1)) { var process; }'],
  ['parameter outside body let', 'function f(value = (process.exitCode = 1)) { let process; }'],
  ['parameter outside initialized body var', 'function f(value = (process.exitCode = 1)) { var process = {}; }'],
  ['parameter closure outside body var', 'function f(value = () => (process.exitCode = 1)) { var process; }'],
  ['concise arrow body', 'const f = process => (process.exitCode = 1);'],
  ['class field outside method parameters', 'class C { field = (process.exitCode = 1); method(process) {} }'],
  ['namespace', 'namespace N { export const C = Array; C.from = replacement; }'],
  ['decorator', 'class C { @decorate(Array.from = replacement) method() {} }', 'module', ['decorators']],
  ['script this', 'this.Array.from = replacement; this.other = replacement;', 'script'],
  ['module this', 'this.Array.from = replacement; this.other = replacement;'],
];

for (const parser of adapters) {
  const program = parser.parseAndScope('Array.from = replacement;');
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  checkDeep(`${ parser.name }/unused site index`, census.mutationCandidateNodes, null);
}

for (const parser of adapters) {
  const program = parser.parseAndScope('Array.from = replacement;');
  const census = collectFileCensus(program.node, [mutationShapesReducer(null, true)]);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure', resolvePure });
  checkTruthy(`${ parser.name }/live site index`, census.mutationCandidateNodes.size > 0);
  for (let pass = 0; pass < 2; pass++) {
    const { mutated, handleSite, finalize } = beginMutationPrePass({ rootNode: program.node, adapter, census });
    withOverlappingWriteScans(() => program.traverse(mutationSiteVisitors(handleSite, true, parser.name === 'babel')));
    finalize();
    checkDeep(`${ parser.name }/pass ${ pass }/released index`, census.mutationCandidateNodes.size, 0);
    checkDeep(`${ parser.name }/pass ${ pass }/complete result`, [...mutated], ['Array.from', 'Array.+']);
  }
}

for (const parser of adapters) {
  const program = parser.parseAndScope('document.title = replacement;');
  const census = collectFileCensus(program.node, [mutationShapesReducer(null, true)]);
  checkTruthy(`${ parser.name }/closed gate has free targets`, census.mutationCandidateNodes.size > 0);
  const { handleSite } = beginMutationPrePass({ rootNode: program.node, adapter: {}, census });
  checkDeep(`${ parser.name }/closed gate skips collection`, handleSite, null);
  checkDeep(`${ parser.name }/closed gate releases index`, census.mutationCandidateNodes.size, 0);
}

for (const parser of adapters) {
  const program = parser.parseAndScope('Promise = self.Promise; self = replacement;');
  const census = collectFileCensus(program.node, [mutationShapesReducer(null, true)]);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure', resolvePure });
  const { mutated, handleSite, finalize } = beginMutationPrePass({ rootNode: program.node, adapter, census });
  withOverlappingWriteScans(() => program.traverse(mutationSiteVisitors(handleSite, true, parser.name === 'babel')));
  const failure = new Error('finalize');
  mutated.has = () => { throw failure; };
  let caught;
  try {
    finalize();
  } catch (error) {
    caught = error;
  }
  checkTruthy(`${ parser.name }/finalize error propagates`, caught === failure);
  checkDeep(`${ parser.name }/finalize error releases index`, census.mutationCandidateNodes.size, 0);
}

for (const parser of adapters) for (const [label, source, sourceType, plugins] of rows) {
  // An independent live patch opens the file gate, so a dropped sibling cannot hide behind it.
  const code = `Array.of = other;\n${ source }`;
  const original = collect(parser, code, false, sourceType, plugins);
  const indexed = collect(parser, code, true, sourceType, plugins);
  checkDeep(`${ parser.name }/${ label }`, indexed.keys, original.keys);
}

// The write still evaluates its key. A call with effects can name a single slot.
for (const parser of adapters) for (const operator of ['??=', '||=']) {
  for (const [prefix, owner, key, expected] of [
    ['', 'globalThis', 'Map', []],
    ['import G from "@core-js/pure/actual/global-this"; ', 'G', 'Map', []],
    ['import M from "@core-js/pure/actual/map/constructor"; ', 'M', 'groupBy', ['Map.groupBy', 'Map.+']],
    ['import M from "@core-js/pure/actual/map/constructor"; ', 'M', null, []],
  ]) {
    const source = `${ prefix }function key() { log(); return ${ JSON.stringify(key) }; }`
      + ` export function install(value) { ${ owner }[${ key ? 'key()' : 'unknown()' }] ${ operator } value; }`;
    const result = collect(parser, source, true, 'module', [], program => collectFileCensus(program.node, [escapedCtorReferencesReducer()]));
    checkDeep(`${ parser.name }/install ${ owner }.${ key } ${ operator }`, result.keys, expected);
  }
  // eslint-disable-next-line no-template-curly-in-string -- The parser under test must see the interpolation.
  const template = '`${key()}`';
  for (const expression of [
    template,
    '"group" + suffix()',
    'prefix() + suffix()',
    'dyn("group" + suffix())',
    `flag ? ${ template } : "group" + suffix()`,
  ]) {
    const source = `
      import M from "@core-js/pure/actual/map/constructor";
      function key() { log(); return "groupBy"; }
      function prefix() { log(); return "group"; }
      function suffix() { log(); return "By"; }
      function dyn(value) { log(); return value; }
      export function install(value) { M[${ expression }] ${ operator } value; }
    `;
    const result = collect(parser, source, true, 'module', [], program => collectFileCensus(program.node, [escapedCtorReferencesReducer()]));
    checkDeep(`${ parser.name }/install ${ expression } ${ operator }`, result.keys, ['Map.groupBy', 'Map.+']);
  }
}

// No unrelated mutation opens the file gate. Every iterated constructor must still be reached.
for (const parser of adapters) for (const kind of ['const', 'let', 'var']) {
  for (const source of ['[Array, Map]', '[(Array), (Map)]', '[Array]']) for (const indexed of [false, true]) {
    const code = indexed
      ? `for (var i = 0, items = ${ source }; i < items.length; i++) { ${ kind } c = items[i]; c.from = replacement; }`
      : `for (${ kind } c of ${ source }) c.from = replacement;`;
    const result = collect(parser, code, true);
    const label = `${ parser.name }/${ kind }/${ source }/${ indexed }`;
    checkTruthy(`${ label }/Array write`, result.keys.includes('Array.from'));
    if (source !== '[Array]') checkTruthy(`${ label }/Map write`, result.keys.includes('Map.from'));
  }
  const clean = collect(parser, `for (${ kind } c of [Array, Map]) c.extra = 1;`, true);
  checkDeep(`${ parser.name }/${ kind }/unrelated key`, clean.keys.includes('Array.from'), false);
}

for (const parser of adapters) for (const [actual, written] of [['flag ? Object : {}', true], ['flag ? {} : local', false]]) {
  const source = `function put(C) { C.groupBy = replacement; } put(${ actual });`;
  const result = collect(parser, source, true, 'module', [], program => collectFileCensus(program.node, [escapedCtorReferencesReducer()]));
  checkDeep(`${ parser.name }/${ actual }/parameter owner`, result.keys.includes('Object.groupBy'), written);
}

// A constructor parameter can lend its prototype to a store without lending it through another object.
for (const parser of adapters) for (const name of ['s', 'S']) for (const store of [
  `${ name }.prototype.at = replacement`,
  `Reflect.set(${ name }.prototype, 'at', replacement)`,
  `Object.defineProperty(${ name }.prototype, 'at', { value: replacement })`,
  `const p = ${ name }.prototype; p.at = replacement`,
  `const p = ${ name }.prototype; Reflect.set(p, 'at', replacement)`,
  `const p = ${ name }.prototype; Object.defineProperty(p, 'at', { value: replacement })`,
]) {
  for (const [call, written] of [['put(String)', true], ['if (flag) put(String)', true], ['class String {} put(String)', false], ['', false]]) {
    const source = `function put(${ name }) { ${ store }; } ${ call }`;
    const result = collect(parser, source, true, 'module', [], program => collectFileCensus(program.node, [escapedCtorReferencesReducer()]));
    checkDeep(`${ parser.name }/${ store }/${ call }/prototype owner`, result.keys.includes('String.prototype.at'), written);
  }
}

// A mixed mutator and a replaceable method retain the actual constructor's prototype.
for (const parser of adapters) for (const [label, source, written] of [
  ['mixed Reflect', "function put(M, s) { M.set(s.prototype, 'at', replacement); } put({ set() {} }, Object); put(Reflect, String);", true],
  ['custom Reflect', "function put(M, s) { M.set(s.prototype, 'at', replacement); } put({ set() {} }, String);", false],
  [
    'mixed Object',
    "function put(M, s) { M.defineProperty(s.prototype, 'at', { value: replacement }); }"
    + ' put({ defineProperty() {} }, Object); put(Object, String);',
    true,
  ],
  [
    'replaceable method',
    'const w = { put(s) { s.prototype.at = replacement; }, swap() { this.put = () => 0; } };'
    + ' if (flag) w.swap(); w.put(String);',
    true,
  ],
  [
    'replaceable method alias',
    'const w = { put(s) { const p = s.prototype; p.at = replacement; }, swap() { this.put = () => 0; } };'
    + ' if (flag) w.swap(); w.put(String);',
    true,
  ],
  ['foreign parameter', 'const s = String; function put(s) { const p = s.prototype; p.at = replacement; } class Local {} put(Local);', false],
]) {
  const result = collect(parser, source, true, 'module', [], program => collectFileCensus(program.node, [escapedCtorReferencesReducer()]));
  checkDeep(`${ parser.name }/${ label }/prototype owner`, result.keys.includes('String.prototype.at'), written);
}

// A captured spread operand resolves where its value was written, also inside a generator.
for (const parser of adapters) for (const [label, code, written] of [
  ['inner writer', 'const X = {}; { const X = Object; args[0] = X; }', true],
  ['inner namesake', 'const X = Object; { const X = {}; args[0] = X; }', false],
  ['separate receiver', 'args[3] = Object;', true],
  ['receiver after resize', 'args.length = 4; args[3] = Object;', true],
  ['optional receiver after resize', 'args.length = 4; if (flag) args[3] = Object;', true],
  ['local receiver after resize', 'args.length = 4; args[3] = {};', false],
  ['generator default', 'args[Symbol.iterator] = function* (target = Object) { yield target; yield "groupBy"; yield replacement; };', true],
  ['local generator default', 'args[Symbol.iterator] = function* (Object = {}) { yield Object; yield "groupBy"; yield replacement; };', false],
  ['delegate', 'args[Symbol.iterator] = function* () { yield* [Object, "groupBy", replacement]; };', true],
]) {
  const source = `const args = [{}, "groupBy", replacement]; ${ code } Reflect.set(...args);`;
  checkDeep(`${ parser.name }/${ label }/spread receiver`, collect(parser, source, true).keys.includes('Object.groupBy'), written);
}

for (const parser of adapters) for (const [label, spread, written] of [
  ['foreign receivers in every arm', 'one ? (two ? [left] : [right]) : [right]', false],
  ['a nested empty array', 'one ? (two ? [] : [right]) : [left]', true],
  ['a nested falsy iterable', 'one ? (flag && [right]) : [left]', true],
]) {
  const source = `const left = {}, right = {}; Reflect.set(Object, 'groupBy', replacement, ...(${ spread }));`;
  // The mutation-only pass conservatively keeps the target. Both plugin paths also supply escape facts.
  checkDeep(`${ parser.name }/${ label }/standalone`, collect(parser, source, true).keys.includes('Object.groupBy'), true);
  const result = collect(parser, source, true, 'module', [], program => collectFileCensus(program.node, [escapedCtorReferencesReducer()]));
  checkDeep(`${ parser.name }/${ label }/selected receiver`, result.keys.includes('Object.groupBy'), written);
}

// After an edit the stored list can still name the original target. An untouched list has exact positions.
for (const parser of adapters) for (const [label, code, written] of [
  ['optional receiver and suffix', 'if (flag) { args[3] = {}; args[4] = 1; }', true],
  ['optional hole', 'if (flag) args[4] = 1;', true],
  ['required hole', 'args[4] = 1;', true],
  ['length supplies a fourth hole', 'args.length = 4;', true],
  ['conditional length leaves the target possible', 'if (flag) args.length = 4;', true],
]) {
  const source = `const args = [Object, "groupBy", replacement]; ${ code } Reflect.set(...args);`;
  checkDeep(`${ parser.name }/${ label }/spread length`, collect(parser, source, true).keys.includes('Object.groupBy'), written);
}

for (const parser of adapters) for (const [operation, written] of [
  ['', false],
  ['args.length = 3;', true],
  ['args.pop();', true],
  ['const n = 3; args.length = n;', true],
  ['const n = 3; if (flag) args.length = n;', true],
  ['const n = 4; args.length = n;', true],
  ['while (args.length > 3) args.pop();', true],
  ['if (flag) { while (args.length > 3) args.pop(); }', true],
  ['while (args.length > 4) args.pop();', true],
]) {
  const source = `const args = [Object, "groupBy", replacement, {}]; ${ operation } Reflect.set(...args);`;
  checkDeep(`${ parser.name }/${ operation }/spread receiver`, collect(parser, source, true).keys.includes('Object.groupBy'), written);
}

// Object.assign copies every source after its target, including indexed stores beyond a gap.
for (const parser of adapters) for (const [label, store, written] of [
  ['sparse source', 'sources[2] = { groupBy: replacement };', true],
  ['optional source', 'if (flag) sources[2] = { groupBy: replacement };', true],
  ['last array index', 'sources[4294967294] = { groupBy: replacement };', true],
  ['named property', 'sources[4294967295] = { groupBy: replacement };', false],
  ['other key', 'sources[2] = { other: replacement };', false],
]) {
  const source = `const sources = [{ a: 1 }]; ${ store } const { assign } = Object; assign(Object, ...sources);`;
  checkDeep(`${ parser.name }/${ label }/assign sources`, collect(parser, source, true).keys.includes('Object.groupBy'), written);
}

// A formal pattern reads the supplied object. A default reads its own object only when selected.
for (const parser of adapters) for (const [label, invoke, observed] of [
  ['skipped direct read', 'if (false) void writer.swap;', false],
  ['unreached reader', 'function read() { void writer.swap; } if (false) read();', false],
  ['live enclosing call', 'function read() { void writer.swap; } if (flag) read();', true],
  ['unused arrow', 'const read = () => writer.swap;', false],
  ['unused assigned function', 'const read = function () { return writer.swap; }; if (false) read();', false],
  ['unselected default expression', 'function read(value = void writer.swap) {} read(1);', false],
  ['selected default expression', 'function read(value = void writer.swap) {} read();', true],
  ['false scalar comparison', 'if (1 > 2) void writer.swap;', false],
  ['true scalar comparison', 'if (1 < 2) void writer.swap;', true],
  ['numeric bigint comparison', 'if (12n < 3n) void writer.swap;', false],
  ['regexp with inline modifier', 'if (/(?i:a)/u !== null) void writer.swap;', true],
  ['statically empty string guard', "if ('') void writer.swap;", false],
  ['unreached switch body', 'switch (0) { default: void writer.swap; case 0: break; }', false],
  ['skipped case test', 'switch (0) { case 0: break; case void writer.swap: break; }', false],
  ['evaluated case test', 'switch (0) { case void writer.swap: break; }', true],
  ['switch fallthrough', 'switch (0) { case 0: case 1: void writer.swap; }', true],
  ['conditional live read', 'if (flag) void writer.swap;', true],
  ['skipped immediate argument', 'if (false) (({ swap }) => 0)(writer);', false],
  ['skipped default call', 'function read(w = writer) { return w.swap; } false && read();', false],
  ['skipped read in caller', 'function read(w) { if (false) return w.swap; } read(writer);', false],
  ['read after return', 'function read(w) { if (true) return; return w.swap; } read(writer);', false],
  ['omitted pattern default', 'function read({ swap } = writer) {} read();', true],
  ['overridden pattern default', 'function read({ swap } = writer) {} read({}); if (false) read();', false],
  ['unknown pattern default', 'function read({ swap } = writer) {} read(value);', true],
  ['escaped pattern default', 'function read({ swap } = writer) {} invoke(read);', true],
  ['discarded generator', 'function* g() { void writer.swap; } g();', false],
  ['resumed generator', 'function* g() { void writer.swap; } g().next();', true],
  ['generator default', 'function* g(x = void writer.swap) {} g();', true],
  ['read of setter alone', '({ set x(v) { void writer.swap; } }).x;', false],
  ['write to setter', '({ set x(v) { void writer.swap; } }).x = 1;', true],
  ['paired getter calls setter', '({ set x(v) { void writer.swap; }, get x() { this.x = 1; } }).x;', true],
  ['computed paired getter', 'const k = "x"; ({ get [k]() { this.x = 1; }, set x(v) { void writer.swap; } }).x;', true],
  ['optional null call', 'const invoke = null; invoke?.(writer.swap);', false],
  ['optional uninitialized call', 'let invoke; invoke?.(writer.swap);', false],
  ['optional reassigned call', 'let invoke = null; invoke = () => 1; invoke?.(writer.swap);', true],
  ['optional overridden default', 'function run(f = null) { f?.(writer.swap); } run(() => 1);', true],
  ['supplied pattern', 'function read({ swap: value }) {} read(writer);', true],
  ['unrelated pattern', 'function read({ other }) {} read(writer);', false],
  ['copied source', 'Object.assign({}, writer);', true],
  ['copy target only', 'Object.assign(writer);', false],
  ['same formal in separate functions', 'function read(w) { return w.swap; } function ignore(w) {} read({}); ignore(writer);', false],
  ['supplied default', 'function read(w = {}) { return w.swap; } read(writer);', true],
  ['omitted default', 'function read(w = writer) { return w.swap; } read();', true],
  ['undefined default', 'function read(w = writer) { return w.swap; } read(void sideEffect());', true],
  ['shadowed undefined', 'function read(w = writer) { return w.swap; } function call(undefined) { read(undefined); } call({});', false],
  ['superseded default', 'function read(w = writer) { return w.swap; } read({});', false],
  ['immediate argument', '((w) => w.swap)(writer);', true],
  ['replaced immediate argument', '((w) => { w = {}; return w.swap; })(writer);', false],
  ['immediate pattern', '(({ swap }) => 0)(writer);', true],
]) {
  const code = `const writer = { get swap() { this.put = C => { C.groupBy = replacement; }; }, put() {} };
    ${ invoke } writer.put(Object);`;
  const program = parser.parseAndScope(code);
  const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
  const { object } = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'groupBy').node;
  checkDeep(`${ parser.name }/${ label }/getter read`, !!census.possibleStaticTargets?.get(object)?.has('Object'), observed);
}

// A stored method can write through this only when called. It needs no index of unrelated Gets.
for (const parser of adapters) {
  const [ordinary, writer] = ['', 'this.put = patch;'].map(body => {
    const program = parser.parseAndScope(`const obj = { arm() { ${ body } }, put(C) { C.groupBy = custom; } };
      void other.unrelated; void obj.arm; obj.put(Object);`);
    const key = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'unrelated').node.property;
    let reads = 0;
    Object.defineProperty(key, 'name', { configurable: true, enumerable: true, get() {
      reads++;
      return 'unrelated';
    } });
    collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
    return reads;
  });
  checkTruthy(`${ parser.name }/method writer leaves unrelated property reads alone`, ordinary > 0 && writer <= ordinary);
}

// Calls in one labelled body share the answer to whether a break targets it.
for (const parser of adapters) for (const argument of ['0', 'Object']) {
  const counts = [2, 32].map(size => {
    const program = parser.parseAndScope(`function put(C) { C.groupBy = patch; } const K = Object;
      outer: { if (stop) break outer; ${ `put(${ argument });`.repeat(size) } put(K); }`);
    const jump = parser.pickPath(program, 'BreakStatement').node;
    const { label } = jump;
    let reads = 0;
    Object.defineProperty(jump, 'label', { configurable: true, enumerable: true, get() {
      reads++;
      return label;
    } });
    const { object } = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'groupBy').node;
    const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
    checkDeep(`${ parser.name }/${ argument }/${ size }/guarded alias`, [...census.possibleStaticTargets.get(object)], ['Object']);
    return reads;
  });
  checkTruthy(`${ parser.name }/${ argument }/break still observed`, counts[0] > 0);
  checkDeep(`${ parser.name }/${ argument }/constant label scans`, counts[1], counts[0]);
}

// Repeated reads of a parameter are shared by the literal owners passed to it.
for (const parser of adapters) for (const shared of [true, false]) {
  const counts = [16, 32].map(size => {
    const methods = 'put() {}, get swapWriter() { this.put = C => { C.groupBy = replacement; }; }';
    const writers = Array.from({ length: shared ? 1 : size }, (_, index) => `const w${ index } = { ${ methods } };`);
    const calls = Array.from({ length: size }, (_, index) => {
      const owner = `w${ shared ? 0 : index }`;
      return `watch(${ owner }); ${ owner }.put(Object);`;
    });
    const watch = `function watch(p) { ${ 'void p.swapWriter;'.repeat(size) } }`;
    const { node } = parser.parseAndScope([...writers, watch, ...calls].join('\n'));
    const { add } = Set.prototype;
    let count = 0;
    // eslint-disable-next-line no-extend-native -- count additions of this getter key during the census
    Set.prototype.add = function (key) {
      if (key === 'swapWriter') count++;
      return add.call(this, key);
    };
    try {
      collectFileCensus(node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
    } finally {
      // eslint-disable-next-line no-extend-native -- restore the original method
      Set.prototype.add = add;
    }
    return count;
  });
  const label = `${ parser.name }/${ shared ? 'one' : 'distinct' } parameter owners`;
  checkTruthy(`${ label }/observed getter`, counts[0] >= 16);
  checkTruthy(`${ label }/linear getter observations`, counts[1] <= 2.5 * counts[0]);
}

// Usage-global reads the file census directly. Its return hints must see a mutation
// through an effective bound receiver, or through the real arm of a mixed invoker.
for (const parser of adapters) for (const [label, code, written] of [
  ['bound parameter', 'function put(C) { const f = Reflect.set.bind(null, C); f("keys", patch); } put(Object);', true],
  ['mixed bind', 'function put(R) { const f = R.set.bind(null, Object); f("keys", patch); } put({ set() {} }); put(Reflect);', true],
  ['extracted mixed set', 'function put(R) { const s = R.set; const f = s.bind(null, Object, "keys"); f(patch); } put({ set() {} }); put(Reflect);', true],
  ['extracted custom set', 'function put(R) { const s = R.set; const f = s.bind(null, Object, "keys"); f(patch); } put({ set() {} });', false],
  ['custom bind', 'function put(R) { const f = R.set.bind(null, Object); f("keys", patch); } put({ set() {} });', false],
  ['conditional apply', 'function put(R) { R.apply.call(null, R.set, null, [Object, "keys", patch]); } put(flag ? Reflect : { apply() {}, set() {} });', true],
  [
    'extracted mixed apply',
    'function put(R) { const apply = R.apply; const f = apply.bind(null, R.set, null); f([Object, "keys", patch]); }'
    + ' put({ apply() {}, set() {} }); put(Reflect);',
    true,
  ],
]) {
  const program = parser.parseAndScope(code);
  const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
  checkDeep(`${ parser.name }/${ label }/Object mutation`, census.mutationRoots.names.has('Object'), written);
}

// A namesake in another frame cannot supply the written parameter's namespace.
for (const parser of adapters) for (const [prefix, actual, written] of [
  ['', 'Array', true],
  ['const x = Map;', 'Array', true],
  ['function other() { const x = Map; }', 'Array', true],
  ['const x = Map;', '{}', false],
]) {
  const program = parser.parseAndScope(`${ prefix } function put(x) { x.from = replacement; } put(${ actual });`);
  const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
  checkDeep(`${ parser.name }/${ prefix }/${ actual }/Array mutation`, census.mutationRoots.names.has('Array'), written);
}

// Reflect.set defaults its receiver only when the fourth argument is absent.
for (const parser of adapters) for (const [suffix, targets] of [['', ['Object']], [',,', []], [', undefined', ['undefined']]]) {
  const args = parser.parseAndScope(`[Object, "groupBy", patch${ suffix }];`).node.body[0].expression.elements;
  const writes = mutatorInstalledValues('Reflect', 'set', args);
  checkDeep(`${ parser.name }/Reflect.set receiver [patch${ suffix }]`, writes.map(write => write.targetNode.name), targets);
}

// Every bound function runs. Counting visits to the ignored operand separates a bounded
// mutator prefix from repeatedly copying the entire chain, independently of wall-clock time.
for (const parser of adapters) for (const [method, bind] of [
  ['Reflect.set', 'Reflect.set.bind(null, Object, "groupBy", () => 1, Object)'],
  ['Reflect.apply', 'Reflect.apply.bind(null, Reflect.set, null, [Object, "groupBy", () => 1])'],
  ['Object.assign', 'Object.assign.bind(null, Object, { groupBy() {} })'],
]) {
  const counts = [16, 32].map(size => {
    const code = [`const f0 = ${ bind };`];
    for (let i = 1; i <= size; i++) code.push(`const f${ i } = f${ i - 1 }.bind(null, 27); f${ i }();`);
    const program = parser.parseAndScope(code.join('\n'));
    let visits = 0;
    for (const statement of program.node.body) {
      const operand = statement.declarations?.[0].init.arguments[1];
      if (operand?.value !== 27) continue;
      const { type } = operand;
      Object.defineProperty(operand, 'type', { get() {
        visits++;
        return type;
      } });
    }
    const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
    checkTruthy(`${ parser.name }/${ method } bound prefix/${ size }/Object mutation`, census.mutationRoots.names.has('Object'));
    return visits;
  });
  checkTruthy(`${ parser.name }/${ method } bound prefix/visited operands`, counts[0] >= 16);
  checkTruthy(`${ parser.name }/${ method } bound prefix/linear operand visits`, counts[1] <= 2.5 * counts[0]);
}

// A later hop changes the mutation receiver; instance fields are not constructor slots.
for (const parser of adapters) for (const source of [
  'const items = [Array]; const c = items[index].prototype; c.from = replacement;',
  'class Items { value = Array; } const c = Items[index]; c.from = replacement;',
]) {
  checkDeep(`${ parser.name }/non-constructor slot/${ source }`, collect(parser, source, true).keys.includes('Array.from'), false);
}

for (const parser of adapters) {
  const outer = collect(parser, 'const items = [Array, Map]; function patch(Array) { const c = items[index]; c.from = replacement; }', true);
  checkTruthy(`${ parser.name }/indexed outer Array`, outer.keys.includes('Array.from'));
  checkTruthy(`${ parser.name }/indexed outer Map`, outer.keys.includes('Map.from'));
  const local = collect(parser, 'function patch(Array, Map) { const items = [Array, Map]; const c = items[index]; c.from = replacement; }', true);
  checkDeep(`${ parser.name }/indexed local Array`, local.keys.includes('Array.from'), false);
  checkDeep(`${ parser.name }/indexed local Map`, local.keys.includes('Map.from'), false);
  const assigned = collect(
    parser,
    'let items; function fill(Array, Map) { items = [Array, Map]; } const c = items[index]; c.from = replacement;',
    true,
  );
  checkDeep(`${ parser.name }/indexed assigned local Array`, assigned.keys.includes('Array.from'), false);
  checkDeep(`${ parser.name }/indexed assigned local Map`, assigned.keys.includes('Map.from'), false);
}

for (const parser of adapters) for (const size of [16, 64]) {
  const source = `Array.from = replacement; function write(local) { ${ 'local.value = 1;'.repeat(size) } }`;
  const original = collect(parser, source, false);
  const indexed = collect(parser, source, true);
  const label = `${ parser.name }/${ size }`;
  checkDeep(`${ label }/complete mutation set`, indexed.keys, ['Array.from', 'Array.+']);
  checkTruthy(`${ label }/observer sees local resolution`, original.lookups >= size);
  checkTruthy(
    `${ label }/local writes need no scoped resolution`,
    indexed.lookups < original.lookups / 4,
    `${ original.lookups } -> ${ indexed.lookups } lookups`,
  );
}

// An unknown computed key must still be resolved on a live global target, but not on
// the thousands of local buffer writes beside it. Logical installs retain their early gate.
for (const parser of adapters) for (const size of [16, 64]) {
  const deopt = collect(parser, 'let box = Array; box[unknown].from = replacement;', true);
  checkDeep(`${ parser.name }/${ size }/receiver-only deopt survives`, deopt.keys, ['Array.*']);
  const prefix = 'Array[keyHolder.unknownKey] = replacement; let buffer = new Int32Array(1);';
  const normal = collect(parser, prefix + 'buffer[keyHolder.unknownKey] = 1;'.repeat(size), true);
  checkDeep(`${ parser.name }/${ size }/live unknown-key mutation`, normal.keys, ['Array.*']);
  checkDeep(`${ parser.name }/${ size }/only live key query`, normal.keyQueries, 1);
  checkDeep(`${ parser.name }/${ size }/one binding lookup per buffer receiver`, normal.bufferLookups, size);
  const logical = collect(parser, prefix + 'buffer[keyHolder.unknownKey] ||= 1;'.repeat(size), true);
  checkDeep(`${ parser.name }/${ size }/logical unknown-key mutation`, logical.keys, ['Array.*']);
  checkDeep(`${ parser.name }/${ size }/logical key gate precedes receiver`, logical.bufferLookups, 0);
}

// The alias fan has already named its leaf. Keep the separate initializer-read proof,
// but do not repeat it when visiting that same leaf's binding and reachable writes.
for (const parser of adapters) for (const [label, source, keys, lookups = 3] of [
  ['constant', 'const buffer = Array; const alias = buffer; alias.from = replacement;', ['Array.from', 'Array.+']],
  [
    'later write',
    'let buffer = Array; const alias = buffer; buffer = Map; alias.from = replacement;',
    ['Array.from', 'Array.+', 'Map.from', 'Map.+'],
  ],
  [
    'live shadow',
    'const buffer = Array; { const buffer = Map; const alias = buffer; alias.groupBy = replacement; }',
    ['Map.groupBy', 'Map.+'],
  ],
  [
    'import',
    'Array.of = other; import buffer from "@core-js/pure/actual/map"; buffer.groupBy = replacement;',
    ['Array.of', 'Array.+', 'Map.groupBy', 'Map.+'],
    1,
  ],
]) {
  const result = collect(parser, source, true);
  checkDeep(`${ parser.name }/alias ${ label }/mutation set`, result.keys, keys);
  checkDeep(`${ parser.name }/alias ${ label }/binding questions`, result.bufferLookups, lookups);
}

// Repeated reads check the order of the same top-level stores.
for (const parser of adapters) {
  const program = parser.parseAndScope('RangeError.isError(0);\n'.repeat(8) + 'Error.isError = replacement;\n'.repeat(16));
  const census = collectFileCensus(program.node, [mutationShapesReducer(null, true)]);
  const create = parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter;
  const adapter = create({ method: 'usage-pure', resolvePure, getMutatedStatics: () => mutated });
  const { mutated, handleSite, finalize } = beginMutationPrePass({ rootNode: program.node, adapter, census });
  program.traverse(mutationSiteVisitors(handleSite, true, parser.name === 'babel'));
  finalize();
  const last = program.node.body.at(-1).expression;
  const { start } = last;
  let scans = 0;
  Object.defineProperty(last, 'start', { get() {
    scans++;
    return start;
  } });
  const reads = [];
  program.traverse({ MemberExpression(path) {
    if (path.node.object.name === 'RangeError') reads.push(path);
  } });
  function lookup(path) {
    return adapter.isMutatedStatic('RangeError', 'isError', { node: path.node, path });
  }
  checkDeep(`${ parser.name }/first inherited read precedes the stores`, lookup(reads[0]), false);
  const once = scans;
  checkTruthy(`${ parser.name }/checked the last store position`, once > 0);
  checkDeep(`${ parser.name }/all remaining inherited reads precede the stores`, reads.slice(1).map(lookup), Array(7).fill(false));
  checkDeep(`${ parser.name }/store order is reused`, scans, once);
}

// All reads of a slot installed by the same Object.assign share its owner in this scope.
for (const parser of adapters) {
  const keys = Array.from({ length: 8 }, (_, i) => `key${ i }`);
  const writes = keys.map(key => `holder.C.${ key } = 1;`).join('\n');
  const program = parser.parseAndScope(`const holder = { C: {} }; Object.assign(holder, { C: Object });\n${ writes }`);
  const census = collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer(null, true)]);
  const { values } = census.containerSlotIndex.assignWrites.get(program.node.body[1].expression);
  const get = values.get.bind(values);
  let reads = 0;
  values.get = key => {
    reads++;
    return get(key);
  };
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure', resolvePure });
  const { mutated, handleSite, finalize } = beginMutationPrePass({ rootNode: program.node, adapter, census });
  withOverlappingWriteScans(() => program.traverse(mutationSiteVisitors(handleSite, true, parser.name === 'babel')));
  finalize();
  checkDeep(`${ parser.name }/assigned slot owner/observed writes`, keys.filter(key => mutated.has(`Object.${ key }`)), keys);
  checkDeep(`${ parser.name }/assigned slot owner/installed value reads`, reads, 1);
}

// Member writes through a replaced realm slot share the replacement proof.
for (const parser of adapters) for (const roots of [8, 65]) {
  const counts = [1, 8].map(members => {
    const source = 'globalThis.Error = class {};\n'.repeat(roots) + 'Error.isError = replacement;\n'.repeat(members);
    let reads = 0;
    const result = collect(parser, source, true, 'module', [], program => {
      for (const { expression } of program.node.body.slice(0, roots)) {
        const value = expression.right;
        Object.defineProperty(expression, 'right', { get() {
          reads++;
          return value;
        } });
      }
    });
    checkDeep(`${ parser.name }/realm replacement/${ roots } roots/${ members } member writes`, result.keys, ['globalThis.Error', 'globalThis.+']);
    return reads;
  });
  checkTruthy(`${ parser.name }/realm replacement/${ roots } roots/reads the sources`, counts[0] >= roots);
  checkDeep(`${ parser.name }/realm replacement/${ roots } roots/member writes reuse the sources`, counts[1], counts[0]);
}

// A retained read with an earlier source span resolves there, past a TS shadow at the
// consumer. Its binding must not be replaced by the consumer's previously found binding.
for (const parser of adapters) {
  const source = 'const H = Array; const held = H; { namespace H { export const from = 1; } H.from = replacement; }';
  const result = collect(parser, source, true, 'module', [], program => {
    const captured = parser.pickPath(program, 'VariableDeclarator', path => path.node.id.name === 'held').node.init;
    const member = parser.pickPath(program, 'MemberExpression', path => path.node.object.name === 'H');
    member.node.object = { ...captured };
  });
  checkDeep(`${ parser.name }/separate receiver read`, result.keys, ['Array.from', 'Array.+']);
}

// An auto-accessor's initializer runs on each new instance and can expose the constructor.
for (const parser of adapters) {
  const source = `const args = [{}, 'groupBy', patch]; let again;
    class K { field = (args[0] = Object); accessor leak = (again = this.constructor); }
    new K(); args[0] = {}; new again(); Reflect.set(...args);`;
  const result = collect(parser, source, true, 'module', ['typescript', 'decoratorAutoAccessors']);
  checkTruthy(`${ parser.name }/auto-accessor can repeat the field write`, result.keys.includes('Object.groupBy'));
}

// Every field changes its own argument list, but all fields run at the same construction.
for (const parser of adapters) {
  const counts = [4, 16].map(size => {
    const names = Array.from({ length: size }, (_, i) => `list${ i }`);
    const code = [
      ...names.map(name => `const ${ name } = [{}, '${ name }', patch];`),
      "class Writer { constructor() { void 'marker'; }",
      ...names.map(name => `${ name } = (${ name }[0] = Object);`),
      '} new Writer();',
      ...names.map(name => `Reflect.set(...${ name });`),
    ].join('\n');
    let reads = 0;
    const result = collect(parser, code, true, 'module', [], program => {
      const [ctor] = program.node.body[size].body.body;
      const marker = (ctor.value ?? ctor).body.body[0].expression.argument;
      const { value } = marker;
      Object.defineProperty(marker, 'value', { get() {
        reads++;
        return value;
      } });
    });
    checkDeep(`${ parser.name }/field constructors/${ size }/installed keys`, names.filter(name => result.keys.includes(`Object.${ name }`)), names);
    return reads;
  });
  checkTruthy(`${ parser.name }/field constructors/scanned the constructor`, counts[0] > 0);
  checkDeep(`${ parser.name }/field constructors/additional fields reuse the call`, counts[1], counts[0]);
}

function collectWithCensus(parser, source, sourceType = 'module', indexed = true) {
  const program = parser.parseAndScope(source, sourceType, []);
  const census = collectFileCensus(program.node, [
    escapedCtorReferencesReducer({ preserveRealmReads: true }),
    mutationShapesReducer(null, indexed),
  ]);
  const passCensus = indexed ? census : {
    ...census,
    hasMutationShapes: true,
    mutationCandidateNodes: null,
    needsMemberMutationVisitor: true,
  };
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    resolvePure,
    collectBindingReferences: parser.makeResolver().collectBindingReferences,
  });
  const { mutated, handleSite, finalize } = beginMutationPrePass({ rootNode: program.node, adapter, census: passCensus });
  if (handleSite) withOverlappingWriteScans(() => program.traverse(mutationSiteVisitors(
    handleSite,
    passCensus.needsMemberMutationVisitor !== false,
    parser.name === 'babel',
  )));
  finalize?.();
  return [...mutated];
}

// Borrowed receiver checks in unrelated functions sharing local names must not recurse.
for (const parser of adapters) {
  const source = `
    function a(e) { var t = e[Symbol.iterator]; if (t) return t.call(e); }
    function b(t) { var e = t[Symbol.toPrimitive]; if (e) return e.call(t, 'default'); }
    function c() { var e = {}; e.next = function () {}; e.throw = function () {}; return e; }
    export { a, b, c };
  `;
  checkDeep(`${ parser.name }/cross-scope borrow namesakes`, collectWithCensus(parser, source), []);
}

// A static method whose callers construction leaves open still writes the owner a visible call hands it.
for (const parser of adapters) for (const [name, head] of [
  ['an ancestor of another module', 'import B from "b"; class C extends B {'],
  ['a built-in ancestor', 'class C extends Error {'],
  ['a call of another static through new.target', 'class C { constructor() { new.target.other(); } static other() {}'],
  ['a constructor handing the instance out', 'class C { constructor() { hand(this); }'],
]) {
  const source = `${ head } static patch(c) { c.from = () => [9]; } } new C(); C.patch(Array); Array.from([1]);`;
  checkDeep(`${ parser.name }/open static writer: ${ name }`, collectWithCensus(parser, source), ['Array.from', 'Array.+']);
}

// ... and its visible calls still pair what a pattern, a container, a selection or a forwarded argument hands it.
for (const parser of adapters) for (const [name, method, call] of [
  ['an object pattern', 'static patch({ c }) { c.from = () => [9]; }', 'C.patch({ c: Array })'],
  ['an array pattern', 'static patch([c]) { c.from = () => [9]; }', 'C.patch([Array])'],
  ['a nested function', 'static patch(c) { function p(x) { x.from = () => [9]; } p(c); }', 'C.patch(Array)'],
  ['a container slot', 'static patch(c) { c.from = () => [9]; }', 'const o = { a: Array }; C.patch(o.a)'],
  ['a selected argument', 'static patch(c) { c.from = () => [9]; }', 'C.patch(flag ? Array : {})'],
  ['another static', 'static inner(x) { x.from = () => [9]; } static patch(t) { C.inner(t); }', 'C.patch(Array)'],
]) {
  const source = `class C extends Error { ${ method } } new C(); ${ call }; Array.from([1]);`;
  checkTruthy(`${ parser.name }/open static writer through ${ name }`, collectWithCensus(parser, source).includes('Array.from'));
}

// Plain dynamic array reads do not open a local array, while __proto__ writes still do.
for (const parser of adapters) {
  const readOnly = `
    const entries = [Map];
    for (let i = 0; i < entries.length; i++) { const item = entries[i]; void item; }
    for (const entry of entries) { entry.from = 1; }
  `;
  checkDeep(`${ parser.name }/dynamic array read stays closed`, collectWithCensus(parser, readOnly), ['Map.from', 'Map.+']);
  const protoWrite = `
    const entries = [Map];
    entries.__proto__ = proto;
    for (let i = 0; i < entries.length; i++) { const item = entries[i]; void item; }
    for (const entry of entries) { entry.from = 1; }
  `;
  checkTruthy(`${ parser.name }/array __proto__ write opens loop`, collectWithCensus(parser, protoWrite).includes('Array.from'));
}

// Closed .next helpers keep for-of closed; open unknown loop elements only touch matching statics.
for (const parser of adapters) {
  const closedNext = `
    function createNode() { return { next: null }; }
    function link(a, b) { a.next = b; }
    link(createNode(), createNode());
    const entries = [{ role: 0 }];
    for (let i = 0; i < entries.length; i++) { const item = entries[i]; item.x = 1; }
    for (const entry of entries) { entry.from = 1; }
  `;
  checkDeep(`${ parser.name }/closed .next helper does not open for-of`, collectWithCensus(parser, closedNext), []);
  const openNextPrefix = `
    export function link(p) { p.prev.next = p.next; }
    const entries = [];
    for (let i = 0; i < entries.length; i++) { const item = entries[i]; item.container = item; }
  `;
  checkDeep(
    `${ parser.name }/unknown loop element skips non-static keys`,
    collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry.role = 1; }`),
    [],
  );
  const matchingStatic = collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry.from = 1; }`);
  checkTruthy(`${ parser.name }/unknown loop element keeps matching static`, matchingStatic.includes('Array.from'));
  checkTruthy(`${ parser.name }/unknown loop element leaves unrelated constructor unpinned`, !matchingStatic.includes('URL.+'));
  const dynamicKey = collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry[k] = 1; }`);
  checkTruthy(`${ parser.name }/unknown loop element with dynamic key still deopts`, dynamicKey.includes('URL.*'));

  // Native static type guards, methods and properties from knownBuiltInReturnTypes stay pinned per owner.
  const isArrayMutated = collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry.isArray = fn; }`);
  checkTruthy(`${ parser.name }/unknown loop element keeps Array.isArray`, isArrayMutated.includes('Array.isArray'));
  checkTruthy(`${ parser.name }/unknown loop element does not pin unrelated owner on isArray`, !isArrayMutated.includes('URL.+'));
  const mathMaxMutated = collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry.max = fn; }`);
  checkTruthy(`${ parser.name }/unknown loop element keeps Math.max`, mathMaxMutated.includes('Math.max'));
  const mathPiMutated = collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry.PI = fn; }`);
  checkTruthy(`${ parser.name }/unknown loop element keeps Math.PI`, mathPiMutated.includes('Math.PI'));
  const fromCharCodeMutated = collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry.fromCharCode = fn; }`);
  checkTruthy(`${ parser.name }/unknown loop element keeps String.fromCharCode`, fromCharCodeMutated.includes('String.fromCharCode'));
  const dateNowMutated = collectWithCensus(parser, `${ openNextPrefix } for (const entry of entries) { entry.now = fn; }`);
  checkTruthy(`${ parser.name }/unknown loop element keeps Date.now`, dateNowMutated.includes('Date.now'));

  // Known literal elements survive when a loop array becomes open via __proto__ or iterator .next writes.
  const openGlobalProto = `
    const roots = [globalThis];
    roots.__proto__ = [];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open __proto__ loop preserves globalThis element`, collectWithCensus(parser, openGlobalProto).includes('globalThis.Map'));
  const openProtoElem = `
    const protos = [Array.prototype];
    protos.__proto__ = [];
    for (let i = 0; i < protos.length; i++) { const proto = protos[i]; void proto; }
    for (const proto of protos) { proto.map = fn; }
  `;
  checkTruthy(`${ parser.name }/open __proto__ loop preserves Array.prototype element`, collectWithCensus(parser, openProtoElem).includes('Array.prototype.map'));
  const openNextGlobal = `
    export function link(p) { p.prev.next = p.next; }
    const roots = [globalThis];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open .next loop preserves globalThis element`, collectWithCensus(parser, openNextGlobal).includes('globalThis.Map'));
  const openNextUnrelatedIter = `
    export function link(p) { p.prev.next = p.next; }
    externalObj[Symbol.iterator] = function* () { yield globalThis; };
    const roots = [{}];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; }
  `;
  checkTruthy(`${ parser.name }/open .next loop with iterator stores does not leak external yield`, !collectWithCensus(parser, openNextUnrelatedIter).includes('globalThis.Map'));
  const unrelatedSetDeleteIter = `
    const realms = new Set();
    realms[Symbol.iterator] = function* () { yield globalThis; };
    delete realms[Symbol.iterator];
    const roots = [{}];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; }
  `;
  checkTruthy(`${ parser.name }/deleted unrelated Set iterator does not leak globalThis.Map`, !collectWithCensus(parser, unrelatedSetDeleteIter).includes('globalThis.Map'));
  const deletedOwnIter = `
    const roots = [{}];
    roots[Symbol.iterator] = function* () { yield globalThis; };
    delete roots[Symbol.iterator];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; }
  `;
  checkTruthy(`${ parser.name }/deleted own iterator drops previous globalThis yield`, !collectWithCensus(parser, deletedOwnIter).includes('globalThis.Map'));
  const restoredOwnIter = `
    const saved = Array.prototype[Symbol.iterator];
    const roots = [{}];
    roots[Symbol.iterator] = function* () { yield globalThis; };
    roots[Symbol.iterator] = saved;
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; }
  `;
  checkTruthy(`${ parser.name }/restored own iterator drops previous globalThis yield`, !collectWithCensus(parser, restoredOwnIter).includes('globalThis.Map'));
  const parenRestoredOwnIter = `
    const saved = Array.prototype[Symbol.iterator];
    const roots = [{}];
    roots[(Symbol.iterator)] = function* () { yield globalThis; };
    roots[Symbol.iterator] = saved;
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; }
  `;
  checkTruthy(`${ parser.name }/restored parenthesized Symbol.iterator drops previous globalThis yield`, !collectWithCensus(parser, parenRestoredOwnIter).includes('globalThis.Map'));
  const openNextWeakMapSetSymbolIter = `
    export function setNext(it, next) { it.next = next; }
    const registry = new WeakMap();
    registry.set({}, Symbol.iterator);
    const roots = [globalThis];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open .next loop ignores WeakMap.set storing Symbol.iterator value`, collectWithCensus(parser, openNextWeakMapSetSymbolIter).includes('globalThis.Map'));
  const openNextWeakMapProtoSetSymbolIter = `
    export function setNext(it, next) { it.next = next; }
    const registry = new WeakMap();
    WeakMap.prototype.set.call(registry, {}, Symbol.iterator);
    const roots = [globalThis];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open .next loop ignores WeakMap.prototype.set.call storing Symbol.iterator value`, collectWithCensus(parser, openNextWeakMapProtoSetSymbolIter).includes('globalThis.Map'));
  const openNextOrdinaryIteratorProp = `
    export function setNext(it, next) { it.next = next; }
    const fields = { iterator: 'cursor' };
    const metadata = {};
    metadata[fields.iterator] = 1;
    const roots = [globalThis];
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open .next loop ignores ordinary non-Symbol .iterator key write`, collectWithCensus(parser, openNextOrdinaryIteratorProp).includes('globalThis.Map'));
  const openNextRefillGlobal = `
    export function setNext(it, next) { it.next = next; }
    const roots = [{}];
    function refill() { roots[1] = globalThis; }
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { refill(); root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open .next loop preserves helper-refilled globalThis`, collectWithCensus(parser, openNextRefillGlobal).includes('globalThis.Map'));
  const openNextBreakKeepsSecondSlot = `
    export function setNext(it, next) { it.next = next; }
    const other = [];
    for (let i = 0; i < other.length; i++) { const root = other[i]; void root; }
    for (const root of [{}, globalThis]) { root.Map = Replacement; break; }
  `;
  checkTruthy(`${ parser.name }/open .next loop with break keeps second slot globalThis`, collectWithCensus(parser, openNextBreakKeepsSecondSlot).includes('globalThis.Map'));
  const openNextInlineUnknownDeopt = `
    export function setNext(it, next) { it.next = next; }
    const other = [];
    for (let i = 0; i < other.length; i++) { const item = other[i]; void item; }
    for (const root of [{}]) { root.from = 1; }
  `;
  checkTruthy(`${ parser.name }/open .next inline literal keeps unknownElements Array.from`, collectWithCensus(parser, openNextInlineUnknownDeopt).includes('Array.from'));
  const openNextPushUnknownDeopt = `
    export function setNext(it, next) { it.next = next; }
    const roots = [{}];
    roots.push({});
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.from = 1; }
  `;
  checkTruthy(`${ parser.name }/open .next pushed identifier array keeps unknownElements Array.from`, collectWithCensus(parser, openNextPushUnknownDeopt).includes('Array.from'));
  const openNextEmptyOwnGen = `
    export function setNext(it, next) { it.next = next; }
    const roots = [globalThis];
    roots[Symbol.iterator] = function* () {};
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; }
  `;
  checkTruthy(`${ parser.name }/open .next loop with own iterator store keeps baseline unknownElements`, !collectWithCensus(parser, openNextEmptyOwnGen).includes('globalThis.Map'));
  const openNextSpreadUnrelatedSetDelete = `
    export function unlink(p) { p.prev.next = p.next; }
    const realms = new Set();
    realms[Symbol.iterator] = function* () { yield globalThis; };
    delete realms[Symbol.iterator];
    Object.assign(...[{}], { Map: 1 });
  `;
  checkTruthy(`${ parser.name }/open .next spread ignores deleted unrelated Set iterator yield`, !collectWithCensus(parser, openNextSpreadUnrelatedSetDelete).includes('globalThis.Map'));
  const openNextInline = `
    export function link(p) { p.prev.next = p.next; }
    const other = [];
    for (let i = 0; i < other.length; i++) { const root = other[i]; void root; }
    for (const root of [globalThis]) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open .next loop preserves inline literal globalThis`, collectWithCensus(parser, openNextInline).includes('globalThis.Map'));
  const openNextPushed = `
    export function link(p) { p.prev.next = p.next; }
    const extra = [globalThis];
    const roots = [{}];
    roots.push(...extra);
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open .next loop preserves pushed globalThis`, collectWithCensus(parser, openNextPushed).includes('globalThis.Map'));
  const definiteCustomIter = `
    const roots = [{}];
    roots[Symbol.iterator] = function* () { yield Math; yield Array; };
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.max = 1; break; }
  `;
  checkDeep(`${ parser.name }/definite custom iterator with break keeps first yield`, collectWithCensus(parser, definiteCustomIter), ['Math.max', 'Math.+']);
  const conditionalBreakIter = `
    const roots = [Math];
    if (flag) roots[Symbol.iterator] = function* () { yield {}; yield globalThis; };
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; break; }
  `;
  checkDeep(
    `${ parser.name }/conditional custom iterator with break skips second yield`,
    collectWithCensus(parser, conditionalBreakIter),
    ['Math.Map', 'Math.+'],
  );
  const bracketIterWithTrailing = `
    const roots = [{}];
    roots[Symbol['iterator']] = function* () { yield globalThis; };
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
    roots[Symbol.iterator] = function* () {};
  `;
  checkTruthy(`${ parser.name }/unhandled computed Symbol["iterator"] survives trailing iterator write`, collectWithCensus(parser, bracketIterWithTrailing).includes('globalThis.Map'));
  const parenIterWithTrailing = `
    const roots = [{}];
    roots[(Symbol.iterator)] = function* () { yield globalThis; };
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = Replacement; }
    roots[Symbol.iterator] = function* () {};
  `;
  checkTruthy(`${ parser.name }/parenthesized Symbol.iterator survives trailing iterator write`, collectWithCensus(parser, parenIterWithTrailing).includes('globalThis.Map'));
  const secondSlotWriteBreakIter = `
    if (flag) Array.prototype[Symbol.iterator] = function* () { yield {}; };
    const roots = [Math, {}];
    roots[1] = globalThis;
    for (const root of roots) { root.Map = 1; break; }
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
  `;
  checkDeep(
    `${ parser.name }/conditional iterator with break ignores second-slot write`,
    collectWithCensus(parser, secondSlotWriteBreakIter),
    ['Array.prototype.Symbol.iterator', 'Array.prototype.+', 'Math.Map', 'Math.+'],
  );
  const helperRefillIter = `
    if (flag) Array.prototype[Symbol.iterator] = function* () { yield {}; };
    const roots = [{}, globalThis];
    roots[1] = {};
    for (const root of roots) { refill(); root.Map = Replacement; }
    function refill() { roots[1] = globalThis; }
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
  `;
  checkTruthy(`${ parser.name }/conditional iterator preserves refilled globalThis element`, collectWithCensus(parser, helperRefillIter).includes('globalThis.Map'));
  const inLoopIterWrite = `
    const roots = [Math];
    if (flag) roots[Symbol.iterator] = function* () { yield {}; };
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) {
      roots[Symbol.iterator] = function* () { yield globalThis; };
      root.Map = 1;
    }
  `;
  checkDeep(
    `${ parser.name }/iterator write inside loop body does not poison current loop`,
    collectWithCensus(parser, inLoopIterWrite),
    ['Math.Map', 'Math.+'],
  );
  const bracketBreakIter = `
    const roots = [Math];
    if (flag) roots[Symbol.iterator] = function* () { yield {}; };
    roots[Symbol['iterator']] = function* () { yield {}; yield globalThis; };
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
    for (const root of roots) { root.Map = 1; break; }
  `;
  checkDeep(
    `${ parser.name }/computed Symbol["iterator"] alongside conditional iterator with break skips second yield`,
    collectWithCensus(parser, bracketBreakIter),
    ['Math.Map', 'Math.+'],
  );
  const interveningIfSlotBreak = `
    const roots = [Math, {}];
    if (flag) roots[Symbol.iterator] = function* () { yield {}; };
    roots[1] = globalThis;
    for (const root of roots) { root.Map = 1; break; }
    for (let i = 0; i < roots.length; i++) { const root = roots[i]; void root; }
  `;
  checkDeep(
    `${ parser.name }/intervening conditional iterator with break ignores second-slot write`,
    collectWithCensus(parser, interveningIfSlotBreak),
    ['Math.Map', 'Math.+'],
  );
  const shadowedLoopVar = `
    const roots = [globalThis];
    roots.__proto__ = [];
    for (const globalThis of roots) { globalThis.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/open __proto__ loop resolves element outside shadowed loop binding`, collectWithCensus(parser, shadowedLoopVar).includes('globalThis.Map'));
  const genDefaultParamIter = `
    Array.prototype[Symbol.iterator] = function* (root = globalThis) { yield root; };
    const roots = [{}];
    for (const root of roots) { root.Map = Replacement; }
  `;
  checkTruthy(`${ parser.name }/custom iterator resolves generator parameter yield in generator scope`, collectWithCensus(parser, genDefaultParamIter).includes('globalThis.Map'));
  const predicatesOnlyOpen = collectWithCensus(
    parser,
    `${ openNextPrefix } function f() { const fn = this.defineProperty; for (const entry of entries) { fn(entry, k, d); } }`,
  );
  checkTruthy(`${ parser.name }/open loop predicatesOnly preserves Array.isArray`, predicatesOnlyOpen.includes('Array.isArray'));

  // Borrow receiver checks isolate namesake owners and distinguish this-reading, Reflect.apply, indirect, and borrowed-invoker calls.
  {
    const borrowEscapes = `
      function a() { const o = { C: Map, m() { return this; } }; o.m.call(o); }
      function b() { const o = { C: Set, m() { return 1; } }; Reflect.apply(o.m, o, []); }
      function c() { const o = { C: WeakMap, m() { return 1; } }; const fn = o.m; fn.call(o); }
      function d(capture) { const o = { C: WeakSet, m() { return 1; } }; const fn = o.m; fn.bind = capture; fn.bind(o)(); }
      export { a, b, c, d };
    `;
    const program = parser.parseAndScope(borrowEscapes, 'module', []);
    const { escapedCtorNames } = collectFileCensus(program.node, [
      escapedCtorReferencesReducer({ preserveRealmReads: true }),
      mutationShapesReducer(null, true),
    ]);
    checkTruthy(`${ parser.name }/this-reading borrow escapes Map`, escapedCtorNames.has('Map'));
    checkTruthy(`${ parser.name }/Reflect.apply borrow keeps Set closed`, !escapedCtorNames.has('Set'));
    checkTruthy(`${ parser.name }/indirect borrow keeps WeakMap closed`, !escapedCtorNames.has('WeakMap'));
    checkTruthy(`${ parser.name }/borrowed invoker escapes WeakSet`, escapedCtorNames.has('WeakSet'));
  }

  // Tagged template invocations on arrays stay closed under ordinary prototype reads and open when Array.prototype is mutated.
  const taggedPush = `
    const entries = [Map];
    entries.push\`x\${ Array }\`;
    for (let i = 0; i < entries.length; i++) { const entry = entries[i]; void entry; }
    for (const entry of entries) { entry.from = 1; }
  `;
  checkDeep(`${ parser.name }/tagged template push stays closed on interpolated Array`, collectWithCensus(parser, taggedPush, 'script'), ['Map.from', 'Map.+', 'Array.from', 'Array.+']);
  const parenTaggedPush = `
    const entries = [Map];
    (entries.push)\`x\${ Array }\`;
    for (let i = 0; i < entries.length; i++) { const entry = entries[i]; void entry; }
    for (const entry of entries) { entry.from = 1; }
  `;
  checkDeep(`${ parser.name }/parenthesized tagged push stays closed on interpolated Array`, collectWithCensus(parser, parenTaggedPush, 'script'), ['Map.from', 'Map.+', 'Array.from', 'Array.+']);
  const customTagOpen = `
    Array.prototype.tag = function () { this.push(Array); };
    const other = [];
    for (let i = 0; i < other.length; i++) { const entry = other[i]; void entry; }
    const entries = [{}];
    entries.tag\`\`;
    for (const entry of entries) { entry.from = 1; }
  `;
  checkTruthy(`${ parser.name }/custom array prototype tag keeps loop open for Array.from`, collectWithCensus(parser, customTagOpen).includes('Array.from'));

  // Explicit closed .next stores under for-of must not trigger arrayIteratorNextWritten or leak spreadCallers.
  for (const [label, storeExpr] of [
    ['Object.assign', 'Object.assign(a, { next: b });'],
    ['Reflect.set', 'Reflect.set(a, "next", b);'],
    ['Object.defineProperty', 'Object.defineProperty(a, "next", { value: b });'],
    ['Reflect.deleteProperty', 'Reflect.deleteProperty(a, "next");'],
  ]) {
    const closedStore = `
      function createNode() { return { next: null }; }
      function link(a, b) { ${ storeExpr } }
      link(createNode(), createNode());
      const entries = [{ role: 0 }];
      for (const entry of entries) { void entry; }
    `;
    const program = parser.parseAndScope(closedStore, 'module', []);
    const census = collectFileCensus(program.node, [
      escapedCtorReferencesReducer({ preserveRealmReads: true }),
      mutationShapesReducer(null, true),
    ]);
    checkTruthy(`${ parser.name }/closed ${ label } .next keeps arrayIteratorNextWritten false`, !census.mutationRoots.arrayIteratorNextWritten);
    checkTruthy(`${ parser.name }/closed ${ label } .next cleans spreadCallers`, !Object.hasOwn(census.mutationRoots, 'spreadCallers'));
  }
  // Non-.next explicit stores under for-of must still clear mutationRoots.spreadCallers.
  {
    const nonNextStore = `
      const box = {};
      Object.assign(box, { foo: 1 });
      for (const entry of [{}]) { void entry; }
    `;
    const program = parser.parseAndScope(nonNextStore, 'module', []);
    const census = collectFileCensus(program.node, [
      escapedCtorReferencesReducer({ preserveRealmReads: true }),
      mutationShapesReducer(null, true),
    ]);
    checkTruthy(`${ parser.name }/non-.next explicit store under for-of cleans spreadCallers`, !Object.hasOwn(census.mutationRoots, 'spreadCallers'));
  }
  // Lowercase for-of head bindings over local arrays match the unrestricted walk without flat name collisions.
  for (const [label, body, expectedKeys] of [
    ['ctors', 'const entries = [Array, Map]; for (const ctor of entries) { ctor.from = 1; }', ['Array.from', 'Map.from']],
    ['prototype', 'const entries = [Array.prototype]; for (const proto of entries) { proto.at = 1; }', ['Array.prototype.at']],
    ['realm', 'const entries = [globalThis]; for (const root of entries) { root.Map = 1; }', ['globalThis.Map']],
    [
      'open .next',
      'export function link(p) { p.prev.next = p.next; } const entries = []; '
        + 'for (let i = 0; i < entries.length; i++) { const item = entries[i]; item.container = item; } '
        + 'for (const ctor of entries) { ctor.from = 1; }',
      ['Array.from'],
    ],
  ]) {
    const indexed = collectWithCensus(parser, body);
    const unrestricted = collectWithCensus(parser, body, 'module', false);
    checkDeep(`${ parser.name }/lowercase for-of ${ label } matches unrestricted`, indexed, unrestricted);
    for (const key of expectedKeys) {
      checkTruthy(`${ parser.name }/lowercase for-of ${ label } records ${ key }`, indexed.includes(key));
    }
  }
  // Unrelated open keys and namesake locals in separate functions do not taint unrelated static slots.
  {
    const sharedHelperNames = `
      export function copy(t) { t.foo = 1; }
      export function spread(x) {
        for (var r = 1; r < arguments.length; r++) { var t = arguments[r]; void t; }
        return Array.from(x).at(0);
      }
    `;
    const program = parser.parseAndScope(sharedHelperNames, 'module', []);
    const { mutationRoots } = collectFileCensus(program.node, [
      escapedCtorReferencesReducer({ preserveRealmReads: true }),
      mutationShapesReducer(null, true),
    ]);
    const create = parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter;
    const adapter = create({ method: 'usage-global', getMutationRoots: () => mutationRoots });
    checkTruthy(`${ parser.name }/scoped valueBound keeps census closed`, mutationRoots.open === false);
    checkTruthy(`${ parser.name }/scoped valueBound keeps unrelated open key off Array.from`, !adapter.isMutatedStaticSlot('Array', 'from'));

    const openProgram = parser.parseAndScope('globalThis[k].foo = 1; export const r = Array.from(x);', 'module', []);
    const { mutationRoots: openRoots } = collectFileCensus(openProgram.node, [
      escapedCtorReferencesReducer({ preserveRealmReads: true }),
      mutationShapesReducer(null, true),
    ]);
    const openAdapter = create({ method: 'usage-global', getMutationRoots: () => openRoots });
    checkTruthy(`${ parser.name }/named opaque write opens census`, openRoots.open === true);
    checkTruthy(`${ parser.name }/named opaque write records foo in openKeys`, openRoots.openKeys?.has('foo') === true);
    checkTruthy(`${ parser.name }/unrelated open key keeps Array.from clean`, !openAdapter.isMutatedStaticSlot('Array', 'from'));
    checkTruthy(`${ parser.name }/unrelated open key marks matching foo`, openAdapter.isMutatedStaticSlot('Object', 'foo'));
  }
  // Closed computed-key writes keep Array.isArray narrowing when isArray is absent, and invalidate when present.
  for (const [label, keys, expected] of [
    ['closed non-guard keys', "flag ? 'from' : 'of'", false],
    ['closed keys with isArray', "flag ? 'from' : 'isArray'", true],
  ]) {
    const source = `(Array as any)[${ keys }] = fn; export const r = Array.isArray(x) ? x.at(0) : 0;`;
    const program = parser.parseAndScope(source, 'module', ['typescript']);
    const { mutationRoots } = collectFileCensus(program.node, [
      escapedCtorReferencesReducer({ preserveRealmReads: true }),
      mutationShapesReducer(null, true),
    ]);
    const create = parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter;
    const adapter = create({ method: 'usage-global', getMutationRoots: () => mutationRoots });
    checkDeep(`${ parser.name }/${ label }`, adapter.isMutatedStaticSlot('Array', 'isArray', { typeGuard: true, path: program }), expected);
  }
  const nsCollapsedSource = `
    namespace N {
      const box: any = {};
      function install(C: any) { C.groupBy = () => 81; }
      function arm(xs: any) { xs[2] = install; }
      function grow(xs: any) { xs.push('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'); }
      const a: any = [box, 'go', () => {}];
      function applyList() { Reflect.set(...a); }
      { ${ 'arm(a);'.repeat(65) } }
      applyList();
      box.go(Object);
      grow(a);
      function never() { ${ 'grow(a);'.repeat(64) } }
    }
  `;
  checkTruthy(`${ parser.name }/namespace inner block past-ceiling list write keeps Object.groupBy`, collectWithCensus(parser, nsCollapsedSource).includes('Object.groupBy'));

  // Shared switch span caches handle live SwitchCase/statement replacement both standalone and inside a traversal.
  for (const [mode, runIn] of [['standalone', fn => fn()], ['traversal', fn => withTraversalCaches(false, fn)]]) {
    const outrunProgram = parser.parseAndScope('switch (0) { default: read(); break; case put(): break; }', 'module', []).node;
    const [sw] = outrunProgram.body;
    const write = sw.cases[1].test;
    function ask() {
      return writeOutrunsUse(write, syntheticNodeAncestry(outrunProgram, sw.cases[0].consequent[0].expression));
    }
    const before = runIn(() => {
      const first = ask();
      sw.cases[0] = structuredClone(sw.cases[0]);
      return [first, ask()];
    });
    checkDeep(`${ parser.name }/switch outrun cache refreshes cloned case (${ mode })`, before, [true, true]);

    const lateProgram = parser.parseAndScope('switch (0) { case check(): function prime() { x = 1; } }', 'module', []).node;
    const [lateSw] = lateProgram.body;
    const [fnDecl] = lateSw.cases[0].consequent;
    const [stmtInFn] = fnDecl.body.body;
    const lateRes = runIn(() => {
      const first = useOutrunsWrite(stmtInFn, syntheticNodeAncestry(lateProgram, lateSw.cases[0].test));
      lateSw.cases[0].consequent[0] = stmtInFn;
      return [first, useOutrunsWrite(stmtInFn, syntheticNodeAncestry(lateProgram, lateSw.cases[0].test))];
    });
    checkDeep(`${ parser.name }/switch late cache refreshes replaced consequent without cloning test (${ mode })`, lateRes, [false, true]);

    const toDefault = parser.parseAndScope('switch (0) { case 0: first(); second(); break; case put(): break; }', 'module', []).node;
    const [dSw] = toDefault.body;
    const putTest = dSw.cases[1].test;
    const dRes = runIn(() => {
      const first = writeOutrunsUse(putTest, syntheticNodeAncestry(toDefault, dSw.cases[0].consequent[0].expression));
      dSw.cases[0].test = null;
      return [
        first,
        writeOutrunsUse(putTest, syntheticNodeAncestry(toDefault, dSw.cases[0].consequent[0].expression)),
        writeOutrunsUse(putTest, syntheticNodeAncestry(toDefault, dSw.cases[0].consequent[1].expression)),
      ];
    });
    checkDeep(`${ parser.name }/switch outrun cache refreshes case turned default (${ mode })`, dRes, [false, true, true]);
  }

  // Sibling clause mutation inside a traversal (including nested traversals) refreshes switch and per-read caches on invalidateScopeVarIndex.
  {
    const prog = parser.parseAndScope('switch (0) { case 0: read(); break; case 1: x = 1; break; case put(): break; }', 'module', []).node;
    const [sw] = prog.body;
    const readPath = syntheticNodeAncestry(prog, sw.cases[1].consequent[0].expression);
    const putTest = sw.cases[2].test;
    const res = withTraversalCaches(false, () => {
      const first = writeOutrunsUse(putTest, readPath);
      sw.cases[0].test = null;
      invalidateScopeVarIndex(readPath);
      return [first, writeOutrunsUse(putTest, readPath)];
    });
    checkDeep(`${ parser.name }/invalidateScopeVarIndex clears switch span caches without rewrittenAncestors`, res, [false, true]);

    const nestedProg = parser.parseAndScope('switch (0) { case 0: read(); break; case 1: x = 1; break; case put(): break; }', 'module', []).node;
    const [nSw] = nestedProg.body;
    const nReadPath = syntheticNodeAncestry(nestedProg, nSw.cases[1].consequent[0].expression);
    const nPutTest = nSw.cases[2].test;
    const nRes = withTraversalCaches(false, () => {
      const before = writeOutrunsUse(nPutTest, nReadPath);
      withTraversalCaches(false, () => {
        nSw.cases[0].test = null;
        invalidateScopeVarIndex(nReadPath);
      });
      return [before, writeOutrunsUse(nPutTest, nReadPath)];
    });
    checkDeep(`${ parser.name }/nested traversal invalidation refreshes outer switch outrun cache`, nRes, [false, true]);

    const lateNestedProg = parser.parseAndScope('switch (0) { case 0: function f() { x = 1; } break; case read(): break; }', 'module', []).node;
    const [lSw] = lateNestedProg.body;
    const [stmtInFn] = lSw.cases[0].consequent[0].body.body;
    const lTestPath = syntheticNodeAncestry(lateNestedProg, lSw.cases[1].test);
    const lRes = withTraversalCaches(false, () => {
      const before = useOutrunsWrite(stmtInFn, lTestPath);
      withTraversalCaches(false, () => {
        lSw.cases[0].consequent[0] = stmtInFn;
        invalidateScopeVarIndex(lTestPath);
      });
      return [before, useOutrunsWrite(stmtInFn, lTestPath)];
    });
    checkDeep(`${ parser.name }/nested traversal invalidation refreshes outer switch late cache`, lRes, [false, true]);

    // Shallow-replacing or swapping the queried SwitchCase without cloning the read refreshes per-read caches.
    const shallowOutrun = parser.parseAndScope('switch (0) { case 0: read(); break; case put(): break; }', 'module', []).node;
    const [soSw] = shallowOutrun.body;
    const soPut = soSw.cases[1].test;
    function soAsk() {
      return writeOutrunsUse(soPut, syntheticNodeAncestry(shallowOutrun, soSw.cases[0].consequent[0].expression));
    }
    const soRes = withTraversalCaches(false, () => {
      const before = soAsk();
      soSw.cases[0] = { ...soSw.cases[0], test: null };
      return [before, soAsk()];
    });
    checkDeep(`${ parser.name }/shallow-replaced SwitchCase refreshes outrun cache without cloning read`, soRes, [false, true]);

    const shallowLate = parser.parseAndScope('switch (0) { case (read(), 0): function f() { x = 1; } }', 'module', []).node;
    const [slSw] = shallowLate.body;
    const [slStmt] = slSw.cases[0].consequent[0].body.body;
    const slTestSeq = slSw.cases[0].test.expression ?? slSw.cases[0].test;
    const [slRead] = slTestSeq.expressions;
    function slAsk() {
      return useOutrunsWrite(slStmt, syntheticNodeAncestry(shallowLate, slRead));
    }
    const slRes = withTraversalCaches(false, () => {
      const before = slAsk();
      slSw.cases[0] = { ...slSw.cases[0], consequent: [slStmt] };
      return [before, slAsk()];
    });
    checkDeep(`${ parser.name }/shallow-replaced SwitchCase refreshes late cache without cloning test`, slRes, [false, true]);

    const swapProg = parser.parseAndScope('switch (1) { case 0: read(); break; default: break; case put(): break; }', 'module', []).node;
    const [swp] = swapProg.body;
    const swpRead = swp.cases[0].consequent[0].expression;
    const swpPut = swp.cases[2].test;
    function swpAsk() {
      return writeOutrunsUse(swpPut, syntheticNodeAncestry(swapProg, swpRead));
    }
    const swpRes = withTraversalCaches(false, () => {
      const before = swpAsk();
      const [firstCase, secondCase] = swp.cases;
      swp.cases[0] = secondCase;
      swp.cases[1] = firstCase;
      return [before, swpAsk()];
    });
    checkDeep(`${ parser.name }/swapped SwitchCase slots refresh outrun cache`, swpRes, [false, true]);

    // Moving a read into case.test, replacing the SwitchStatement, or moving a read across switches refreshes on invalidateScopeVarIndex.
    const toTestProg = parser.parseAndScope('switch (0) { case 0: const { Object: C } = globalThis; C.groupBy; }', 'module', []).node;
    const [ttSw] = toTestProg.body;
    const [ttClause] = ttSw.cases;
    const [ttDecl, ttReadStmt] = ttClause.consequent;
    const ttRead = ttReadStmt.expression.object;
    const ttSpan = { start: ttDecl.start, end: ttDecl.end };
    const ttRes = withTraversalCaches(false, () => {
      const before = aliasSpanDominatesUse({ span: ttSpan, useStart: ttRead.start, usagePath: syntheticNodeAncestry(toTestProg, ttRead) });
      ttClause.test = ttClause.consequent.pop().expression;
      const afterPath = syntheticNodeAncestry(toTestProg, ttRead);
      invalidateScopeVarIndex(afterPath);
      return [before, aliasSpanDominatesUse({ span: ttSpan, useStart: ttRead.start, usagePath: afterPath })];
    });
    checkDeep(`${ parser.name }/read moved from case body into case test refreshes late cache`, ttRes, [true, false]);

    const repSwProg = parser.parseAndScope('let x = 0; switch (0) { case 0: read(x); break; case x = 1: break; }', 'module', []).node;
    const [, repSw] = repSwProg.body;
    const [repArg] = repSw.cases[0].consequent[0].expression.arguments;
    const repWrite = repSw.cases[1].test;
    const repRes = withTraversalCaches(false, () => {
      const before = writeOutrunsUse(repWrite, syntheticNodeAncestry(repSwProg, repArg));
      const [first, last] = repSw.cases;
      repSwProg.body[1] = { ...repSw, cases: [{ ...first, test: null }, last] };
      const afterPath = syntheticNodeAncestry(repSwProg, repArg);
      invalidateScopeVarIndex(afterPath);
      return [before, writeOutrunsUse(repWrite, afterPath)];
    });
    checkDeep(`${ parser.name }/replaced SwitchStatement refreshes outrun cache on invalidateScopeVarIndex`, repRes, [false, true]);

    const crossSwProg = parser.parseAndScope(
      'switch (0) { case 0: read(); break; } switch (1) { default: break; case put(): break; }',
      'module',
      [],
    ).node;
    const [crossA, crossB] = crossSwProg.body;
    const [crossStmt] = crossA.cases[0].consequent;
    const crossRead = crossStmt.expression;
    const crossPut = crossB.cases[1].test;
    const crossRes = withTraversalCaches(false, () => {
      const before = writeOutrunsUse(crossPut, syntheticNodeAncestry(crossSwProg, crossRead));
      crossB.cases[0].consequent.unshift(crossA.cases[0].consequent.shift());
      const afterPath = syntheticNodeAncestry(crossSwProg, crossRead);
      invalidateScopeVarIndex(afterPath);
      return [before, writeOutrunsUse(crossPut, afterPath)];
    });
    checkDeep(`${ parser.name }/read moved across switches refreshes outrun cache on invalidateScopeVarIndex`, crossRes, [false, true]);

    // Reversing whole SwitchCase clauses preserves tests that now execute ahead of a body despite later source spans.
    const revDefProg = parser.parseAndScope(
      'let C = Object; switch (0) { default: use(C.groupBy); break; case C = Map: break; }',
      'module',
      [],
    ).node;
    const [, revDefSw] = revDefProg.body;
    const revDefRead = revDefSw.cases[0].consequent[0].expression.arguments[0].object;
    const revDefWrite = revDefSw.cases[1].test;
    revDefSw.cases.reverse();
    checkDeep(
      `${ parser.name }/reversed default and case keeps outrunning test write`,
      noReassignmentReachesUsage({ reassignmentNodes: [revDefWrite], usagePath: syntheticNodeAncestry(revDefProg, revDefRead) }),
      false,
    );

    const revCaseProg = parser.parseAndScope(
      'let C = Object; switch (0) { case 0: use(C.groupBy); break; case C = Map: break; }',
      'module',
      [],
    ).node;
    const [, revCaseSw] = revCaseProg.body;
    const revCaseRead = revCaseSw.cases[0].consequent[0].expression.arguments[0].object;
    const revCaseWrite = revCaseSw.cases[1].test;
    revCaseSw.cases.reverse();
    checkDeep(
      `${ parser.name }/reversed cases without default keep outrunning test write`,
      noReassignmentReachesUsage({ reassignmentNodes: [revCaseWrite], usagePath: syntheticNodeAncestry(revCaseProg, revCaseRead) }),
      false,
    );
  }

  // Hoisted FunctionDeclaration moved out of a block and live declaration moved out of a FunctionDeclaration both follow innermost span.
  {
    const prog = parser.parseAndScope('switch (0) { case (prime(), read(), 0): { function prime() { x = 1; } } }', 'module', []).node;
    const [sw] = prog.body;
    const [clause] = sw.cases;
    const [block] = clause.consequent;
    const fn = block.body.shift();
    clause.consequent.unshift(fn);
    const [writeInFn] = fn.body.body;
    checkDeep(`${ parser.name }/moved direct FunctionDeclaration still excludes its original span`, useOutrunsWrite(writeInFn, syntheticNodeAncestry(prog, clause.test)), false);

    const outProg = parser.parseAndScope(
      'switch (0) { default: function spare() { const { Object: C } = globalThis; } break; case C.groupBy("z", String): break; }',
      'module',
      [],
    ).node;
    const [outSw] = outProg.body;
    const [defBody, caseTest] = outSw.cases;
    const [spare] = defBody.consequent;
    const decl = spare.body.body.shift();
    defBody.consequent.splice(1, 0, decl);
    const read = caseTest.test.callee.object;
    const readPath = syntheticNodeAncestry(outProg, read);
    checkDeep(
      `${ parser.name }/declaration moved out of direct FunctionDeclaration stays late`,
      [useOutrunsWrite(decl, readPath), aliasSpanDominatesUse({ span: { start: decl.start, end: decl.end }, useStart: read.start, usagePath: readPath })],
      [true, false],
    );
  }

  // Deferred arrow and instance field inside SwitchCase.test must not claim to outrun a SwitchCase.consequent write.
  {
    const prog = parser.parseAndScope(
      'let change = () => {}; switch (0) { case (change = () => { e.K = "of"; }, 0): e.K = "from"; change(); }',
      'module',
      [],
    ).node;
    const [, sw] = prog.body;
    const [clause] = sw.cases;
    const testSeq = clause.test.expression ?? clause.test;
    const arrowWrite = testSeq.expressions[0].right.body.body[0].expression;
    const bodyWrite = clause.consequent[0].expression;
    checkDeep(
      `${ parser.name }/deferred arrow in case test does not outrun case body write`,
      noReassignmentReachesUsage({ reassignmentNodes: [bodyWrite], usagePath: syntheticNodeAncestry(prog, arrowWrite) }),
      false,
    );

    const fieldProg = parser.parseAndScope(
      'let Cls; switch (0) { default: e.K = "from"; new Cls(); break; case (Cls = class { f = e.K = "of"; }, 1): break; }',
      'module',
      [],
    ).node;
    const [, fSw] = fieldProg.body;
    const [defClause, fClause] = fSw.cases;
    const fTestSeq = fClause.test.expression ?? fClause.test;
    const fieldWrite = fTestSeq.expressions[0].right.body.body[0].value;
    const fBodyWrite = defClause.consequent[0].expression;
    checkDeep(
      `${ parser.name }/deferred instance field in case test does not outrun default body write`,
      noReassignmentReachesUsage({ reassignmentNodes: [fBodyWrite], usagePath: syntheticNodeAncestry(fieldProg, fieldWrite) }),
      false,
    );
  }

  // Deeply nested and overlapping synthetic switches still exclude inner hoisted FunctionDeclarations.
  {
    const depth = 12;
    const src = `${ 'switch (0) { case 0: '.repeat(depth) }function prime() { x = 1; }${ ' }'.repeat(depth) }`;
    const prog = parser.parseAndScope(src, 'module', []).node;
    let [cur] = prog.body;
    for (let i = 1; i < depth; i++) [cur] = cur.cases[0].consequent;
    const [innerWrite] = cur.cases[0].consequent[0].body.body;
    const outerTestPath = syntheticNodeAncestry(prog, prog.body[0].cases[0].test);
    checkDeep(`${ parser.name }/deeply nested switch hoisted function excluded`, useOutrunsWrite(innerWrite, outerTestPath), false);

    const overlapProg = parser.parseAndScope(
      'switch (0) { case 0: switch (1) { case 1: a = 1; } switch (2) { case 2: switch (3) { case 3: function inner() { x = 2; } } } }',
      'module',
      [],
    ).node;
    const [outerSw] = overlapProg.body;
    const [sw1, sw2] = outerSw.cases[0].consequent;
    // Overlap sw2's span with sw1 so buildDisjointNestedSwitches must flatten sw2 including sw3.
    sw2.start = sw1.start;
    const [sw3] = sw2.cases[0].consequent;
    const [overlapWrite] = sw3.cases[0].consequent[0].body.body;
    checkDeep(
      `${ parser.name }/overlapping nested switch flattens deeper hoisted function`,
      useOutrunsWrite(overlapWrite, syntheticNodeAncestry(overlapProg, outerSw.cases[0].test)),
      false,
    );
  }

  // Range-only declSpan copies match the AST node identity answer for switch case bodies and hoisted functions.
  const spanProgram = parser.parseAndScope(
    'switch (0) { default: const { Object: C } = globalThis; function prime() { x = 1; } break; case C.groupBy("z", String): break; }',
    'module',
    [],
  ).node;
  const [spanSw] = spanProgram.body;
  const [decl, fnDecl] = spanSw.cases[0].consequent;
  const [fnWrite] = fnDecl.body.body;
  const testRead = spanSw.cases[1].test.callee.object;
  const testPath = syntheticNodeAncestry(spanProgram, testRead);
  const declSpan = { start: decl.start, end: decl.end };
  checkDeep(`${ parser.name }/switch useOutrunsWrite matches plain range span`, [
    useOutrunsWrite(decl, testPath),
    useOutrunsWrite(declSpan, testPath),
    aliasSpanDominatesUse({ info: { aliasDeclSpan: declSpan }, useStart: testRead.start, usagePath: testPath }),
    useOutrunsWrite(fnWrite, testPath),
    useOutrunsWrite({ start: fnWrite.start, end: fnWrite.end }, testPath),
  ], [true, true, false, false, false]);
}

finish();
