// Unit tests for re-transform stability: a build can run the plugin over already-transformed output
// (a second pass, a sibling that re-emits, `phase: 'pre+post'`), and the injection set has to be a
// fixed point there. a second pass that re-injects would duplicate imports, and one that drops an
// import would leave the polyfill missing - both are silent, since the FIRST pass looks correct
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createChecker } from '../polyfill-provider/harness.mjs';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';

const { BABEL_REQUIRE_FROM } = process.env;
const requireBabel = BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');

const { check, finish } = createChecker('transform-idempotence');

// one representative per mechanism the defense cycle touched: the answer each one produces has to
// survive being fed its own output
const CASES = [
  ['computed optional call retains the receiver type', 'function get(value) { mark(); return value; }\n'
    + 'export const r = get({ at: null })[(key(), "at")]?.(arg()).toFixed(1);'],
  [
    'selected container resolves both statics on its first pass',
    'export function f(flag) { const { C: { groupBy } } = flag ? { C: Map } : { C: Object }; return groupBy; }',
  ],
  ['patched static', 'Object.create = shim;\nvar o = Object.create(null);\nexport const r = o.at(0);'],
  ['reachable-value union', 'let x = null;\nconst f = () => x.at(0);\nx = [1];\nexport const r = f();'],
  ['installed prototype', 'let o = { __proto__: Array.prototype };\nexport const r = o.at(-1);'],
  ['patch through a proxy import', 'import g from "core-js/actual/global-this";\ng.Object.create = shim;\nvar o = Object.create(null);\nexport const r = o.at(0);'],
  ['patch through a lowered require', 'var g = require("core-js/actual/global-this");\ng.Object.create = shim;\nvar o = Object.create(null);\nexport const r = o.at(0);'],
  ['prototype patch', 'Array.prototype.at = shim;\nvar a = [1];\nexport const r = a.at(0);'],
  // the LOGICAL-assignment spelling of that patch: its detect is the operator's own read, which no
  // node spells - so the render leaves the `||=` host exactly as the source wrote it, and a pass
  // that re-claims it prepends a second dispatch. the growth is one dispatch per pass and
  // converges on nothing, which a single-pass fixture cannot see
  ['logical-assignment patch', 'Array.prototype.flatMap ||= shim;\nexport const r = typeof Array.prototype.flatMap;'],
  ['nullish-assignment patch', 'Array.prototype.flatMap ??= shim;\nexport const r = typeof Array.prototype.flatMap;'],
  // declaration-driven resolution: the type each of these reads is re-derived from source on the
  // second pass, so a rule that depends on statement ORDER or on a declaration's neighbours has to
  // land on the same answer once the injected imports sit in front of it
  ['enum member kind', 'enum E { A = "x", B }\nconst v = E.B;\nexport const r = v.at(0);', true],
  ['discriminant narrow', 'type U = { k: 1; v: number[]; } | { k: "1"; v: string; };\ndeclare const u: U;\nexport const r = u.k === 1 ? u.v.at(0) : "";', true],
  ['branch-exit narrow', 'declare const c: boolean;\nexport function f() {\n  let x: number[] | string = [1, 2, 3];\n'
    + '  if (c) { x = "abc"; } else { return; }\n  return x.at(0);\n}', true],
  ['typeof member of a reassigned container', 'let o = { f: [1, 2, 3] };\no = { f: "t" } as any;\ndeclare const q: typeof o.f;\nexport const r = q.at(0);', true],
  ['overload retarget', 'declare function fn(x: number): number[];\ndeclare function fn(x: string): number[];\n'
    + 'declare const q: ReturnType<typeof fn>;\nexport const r = q.at(0);', true],
  ['boxed-wrapper conditional', 'type C<T> = T extends String ? number[] : string;\ndeclare const v: C<string>;\nexport const r = v.at(0);', true],
  ['mapped key-set', 'type M<T> = { [K in keyof { a: unknown; }]: T[K] };\ndeclare const p: M<{ a: number[]; extra: string; }>;\nexport const r = p.a.at(0);', true],
  ['type-param shadows a container', 'export function f<Array>(x: Array) { return x.at(0); }', true],
  // the second pass re-reads a sequence whose first operand carries the spread, and a pattern whose
  // flat key already holds the default the first pass gave it - both have to stay put
  ['spread argument keeps its receiver', 'export const r = (() => Array)(...poison).from(x);'],
  // the proxy-root import surface: the interop `.default` hop and the TS require-import twin both
  // re-resolve on the second pass off the SAME source recognition, so the injection set holds
  ['interop default chain', 'function _interopRequireDefault(m) { return m && m.__esModule ? m : { default: m }; }\n'
    + 'var X = _interopRequireDefault(require("@core-js/pure/actual/global-this"));\nexport const r = X.default.Map.groupBy([], x => x);'],
  ['ts import-equals member read', 'import g = require("@core-js/pure/actual/global-this");\nexport const r = g.Map.groupBy([], x => x);', true],
  // the opaque-root guarded static: the second pass re-reads the memoized guard + collapsed
  // static and must neither re-guard nor re-collapse
  ['opaque root guarded static', 'const f = () => globalThis;\nexport const r = f()?.window?.Array.of(5).at(0);'],
  ['mixed pattern permanent mirror bail', 'export const r = (({ Set, Array: { from }, [k()]: y } = globalThis) => [Set, from, y])();'],
  // the per-hop scope-advanced alias walks: the key alias, the transitive callee alias and the
  // bare-global alias each re-resolve through their declaration scopes on the second pass
  ['alias-resolved computed key', "const j = 'from';\nconst k = j;\nexport const r = Array[k]?.([1]);"],
  ['transitive callee alias root', 'const mk = () => globalThis;\nconst q = mk;\nexport const r = q()?.window?.self?.Array.of(1).at(0);'],
  ['bare-global alias static claim', 'const g = globalThis;\nconst h = g;\nexport const r = h.window?.self?.Map;'],
  // the second pass sees the FIRST pass's minted ctor import; the patch through it must
  // register the mutated static (the minted-shape gate + ctor-source recognition), or the
  // re-run substitutes the polyfill over the user's patch
  ['patch through a minted ctor import', 'import _Map from "@core-js/pure/actual/map/constructor";\n_Map.groupBy = patched;\nexport const r = _Map.groupBy([], f);'],
  // the first pass hands a type-instantiation slot's arguments to the call above it and drops the
  // instantiation node; the second pass reads the folded spelling, where there is no node left to
  // fold and the type arguments must not be taken for a second, nested instantiation
  ['instantiation folded into its call', 'export const r = ((Array.from as any)<any>)([1, [2]]);', true],
  ['instantiation over a loose slot', 'declare const c: boolean;\nexport const r = ((c ? Array.of : Array.from)<any>)([1]);', true],
  // the pass's own reprint lays the nodes sharing a covered line one per line, and the second
  // pass reads the directives off that text: every covered node has to be led by its own
  // directive there, or the second pass injects for the reads the author opted out
  ['directive over two statements', '// core-js-disable-next-line\nuse(a.at(0)); use(b.flat());\nexport const r = c.includes(0);'],
  ['trailing -line over two statements', 'use(a.at(0)); use(b.flat()); // core-js-disable-line\nexport const r = c.includes(0);'],
  ['trailing -line over a one-line block', 'if (q) { use(a.at(0)); use(b.flat()); } // core-js-disable-line\nexport const r = c.includes(0);'],
  ['directive over two pattern properties', 'const {\n  // core-js-disable-next-line\n  at, flat,\n  includes,\n} = arr;\nexport const r = [at, flat, includes];'],
  ['directive over two class members', 'class A {\n  // core-js-disable-next-line\n  m() { return a.at(0); } n() { return b.flat(); }\n}\nexport const r = A;'],
  ['directive inside a switch', 'switch (x) {\n  // core-js-disable-next-line\n  case 1: use(a.at(0)); use(b.flat());\n}\nexport const r = c.includes(0);'],
  ['directive inside the parens of a throw', 'export function f() {\n  throw (\n    // core-js-disable-next-line\n    a.at(0)\n  );\n}\nexport const r = c.includes(0);'],
  // the comment under a hashbang is the hashbang's trailing copy too: the import block unshifted
  // between them must not take the directive away from the statement it marks
  ['directive under a hashbang', '#!/usr/bin/env node\n// core-js-disable-next-line\nuse(a.at(0));\nexport const r = c.includes(0);'],
  // the CommonJS wrapper that REBINDS `require`: a `var` only redeclares a name the host handed in
  // as a parameter, so the format owner keeps the `require` spelling and the second pass has to
  // read that call back as the load it is instead of injecting a second one beside it
  ['require injection under a rebound require', 'var require = wrap(require);\nmodule.exports = [1, 2, 3].at(0);', false, 'input.cjs'],
];

const OPTIONS = { method: 'usage-global', version: '4.0', targets: { ie: 11 } };

function injectedModules(code) {
  return code.matchAll(/modules\/(?<name>[\w\-.]+)"/g).map(match => match.groups.name).toArray();
}

for (const [label, source, ts, file] of CASES) {
  // a TS case keeps its annotations in the output, so the second pass re-parses them - hence the
  // parser plugin and a filename the pipeline reads as TS; a case that NAMES its own file picks the
  // module format instead, which is what the injection spelling follows from
  const config = {
    configFile: false,
    babelrc: false,
    plugins: [[babelPlugin, OPTIONS]],
    filename: file ?? (ts ? 'input.ts' : 'input.mjs'),
    ...ts && { parserOpts: { plugins: ['typescript'] } },
  };
  const first = (await transformAsync(source, config)).code;
  const second = (await transformAsync(first, config)).code;
  const before = injectedModules(first);
  const after = injectedModules(second);
  check(`re-transform keeps the set: ${ label }`, after.join(','), before.join(','));
  check(`re-transform adds no duplicate: ${ label }`, after.length, new Set(after).size);
}

finish();
