import { deepEqual, equal, notEqual, ok, throws } from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'oxc-parser';
import { commentSignature, fixtureOutputsAgree, strip } from './structural.mjs';
import { phaseImportVerdict, coreJSImports, importSources, moduleSpecifierEntries, transformPrePost } from './phase-imports.mjs';
import { fixtureAllowsModuleFallback, parseFixture, parseFixtureOrNull } from './fixture-lang.mjs';
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';

for (const id of ['input.js', 'input.cjs', 'input.cts']) {
  const parsed = parseFixtureOrNull(id, 'if (false) return; require("core-js/modules/es.array.at");');
  ok(parsed, `${ id }: wrapper syntax is compared`);
  equal(parsed.program.sourceType, 'script');
  deepEqual(importSources(parsed.program), ['core-js/modules/es.array.at']);
  equal(parseFixtureOrNull(id, 'if (false) return ('), null, `${ id }: malformed output still fails`);
  ok(parseFixture(id, 'if (false) return (').errors.length, `${ id }: preserve the diagnostic`);
}
for (const id of ['input.cjs', 'input.CJS', 'input.cts', 'input.CTS']) {
  equal(parseFixtureOrNull(id, 'export const a = 1;'), null, `${ id }: rejects export by default`);
  equal(parseFixtureOrNull(id, 'import "core-js/modules/es.array.at";'), null, `${ id }: rejects import by default`);
  equal(parseFixture(id, 'const a = 1;').program.sourceType, 'script', `${ id }: plain code parses as CommonJS`);
  equal(fixtureAllowsModuleFallback(id, 'const a = 1;'), false, `${ id }: plain CommonJS forbids ESM fallback`);
  equal(fixtureAllowsModuleFallback(id, 'export const a = 1;'), true, `${ id }: source-wins ESM allows fallback`);
  ok(parseFixtureOrNull(id, 'export const a = 1;', { allowModuleFallback: true }), `${ id }: explicit fallback accepts source-wins ESM`);
}
for (const id of ['input.cts', 'input.CTS']) {
  for (const cjsTs of [
    'import x = require("pkg");',
    'export import x = require("pkg");',
    'export = 1;',
    'import type { Foo } from "pkg";',
    'export type { Foo };',
    'export default interface X {}',
    'declare const x: number;',
  ]) {
    const parsed = parseFixtureOrNull(id, cjsTs);
    ok(parsed, `${ id }: accepts CommonJS TypeScript form ${ cjsTs }`);
    equal(parsed.program.sourceType, 'script', `${ id }: CommonJS TypeScript stays script`);
  }
  equal(fixtureAllowsModuleFallback(id, 'export default interface X {}'), false, `${ id }: erasable export default interface stays CommonJS`);
  equal(parseFixtureOrNull(id, 'import "pkg"; return;'), null, `${ id }: rejects ESM + top-level return`);
  equal(parseFixtureOrNull(id, 'import "pkg"; return;', { allowModuleFallback: true }), null, `${ id }: fallback still rejects ESM + top-level return`);
  equal(fixtureAllowsModuleFallback(id, 'import "pkg"; return;'), false, `${ id }: invalid in both modes forbids fallback`);
}
for (const id of ['input.mjs', 'input.mts']) {
  equal(parseFixtureOrNull(id, 'return;'), null, `${ id }: ESM has no wrapper`);
  ok(parseFixtureOrNull(id, 'export const r = 3;'));
}

const comparisonOptions = { plugins: [['@core-js', { method: 'usage-pure' }]] };
const authoredSource = 'const a = 1;\n// @ts-expect-error\nconst b = 2;';
const misplaced = '// @ts-expect-error\nconst a = 1;\nconst b = 2;';
equal(fixtureOutputsAgree(authoredSource, authoredSource, misplaced, comparisonOptions, 'input.ts'), false);
equal(fixtureOutputsAgree(authoredSource, misplaced, authoredSource, comparisonOptions, 'input.ts'), false);
equal(fixtureOutputsAgree(authoredSource, authoredSource, authoredSource, comparisonOptions, 'input.ts'), true);
for (const note of ['/* next */', '\n// @ts-expect-error\n']) {
  const source = `for (let a = Array.from(xs), ${ note } b = 2;;) break;`;
  const printed = source.replace('Array.from(xs)', '_from(xs)');
  const moved = printed.replace(`, ${ note } b`, ', b').replace('let a', `let ${ note } a`);
  equal(fixtureOutputsAgree(source, printed, moved, comparisonOptions, 'input.ts'), false);
  equal(fixtureOutputsAgree(source, moved, printed, comparisonOptions, 'input.ts'), false);
  equal(fixtureOutputsAgree(source, printed, printed.replace('b = 2', 'b=2'), comparisonOptions, 'input.ts'), true);
}
const optionalCallee = '((f || g)<T>) /* c */ ?.(x);';
const wrappedCallee = '((f || g)<T> /* c */)?.(x);';
const insideArguments = '((f || g)<T>)?.(/* c */ x);';
equal(fixtureOutputsAgree(optionalCallee, optionalCallee, wrappedCallee, comparisonOptions, 'input.ts'), true);
equal(fixtureOutputsAgree(optionalCallee, wrappedCallee, insideArguments, comparisonOptions, 'input.ts'), false);
{
  const source = '(obj) /* receiver */ ?. /* chain */ [ /* key */ name ];';
  const compact = 'obj /* receiver */?. /* chain */[/* key */ name];';
  const moved = 'obj /* receiver */?.[ /* chain */ /* key */ name];';
  equal(fixtureOutputsAgree(source, source, compact, comparisonOptions, 'input.mjs'), true);
  equal(fixtureOutputsAgree(source, compact, moved, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(source, moved, compact, comparisonOptions, 'input.mjs'), false);
}
// A lowered empty call has one generated receiver. Its trailing trivia can fall
// on either side of the closing parenthesis, while the callee and first argument are distinct.
for (const source of ['arr.flat(/* note */);', 'arr.flat /* note */ ();']) {
  const callee = '_flat(arr) /* note */ .call(arr);';
  const before = '_flat(arr).call(/* note */ arr);';
  const after = '_flat(arr).call(arr /* note */);';
  const outside = '_flat(arr).call(arr) /* note */;';
  equal(fixtureOutputsAgree(source, after, outside, comparisonOptions, 'input.mjs'), true);
  for (const [left, right] of [[callee, before], [callee, after], [callee, outside], [before, after], [before, outside]]) {
    equal(fixtureOutputsAgree(source, left, right, comparisonOptions, 'input.mjs'), false);
  }
}
for (const [before, moved] of [
  ['/* note */ a(); b();', 'a(); /* note */ b();'],
  ['const [/* note */ x, y] = source;', 'const [x, /* note */ y] = source;'],
  ['const a = [/* @__PURE__ */ f(), g()];', 'const a = [f(), /* @__PURE__ */ g()];'],
  ['class C {\n// @ts-expect-error\nx = 0; y = 1; }', 'class C { x = 0;\n// @ts-expect-error\ny = 1; }'],
  ['import(/* @vite-ignore */ a); import(b);', 'import(a); import(/* @vite-ignore */ b);'],
  ['read(/* note */ x, y);', 'read(x, /* note */ y);'],
  ['const /* note */ x = value;', 'const x /* note */ = value;'],
  ['const x /* text = */ = run();', 'const x = /* text = */ run();'],
  ['x /* note */ = run();', 'x = /* note */ run();'],
  ['const x /*#__PURE__*/ = new Foo();', 'const x = /*#__PURE__*/ new Foo();'],
  ['x /*@__PURE__*/ = run();', 'x = /*@__PURE__*/ run();'],
  ['test /*#__PURE__*/ ? run() : b;', 'test ? /*#__PURE__*/ run() : b;'],
  ['test ? a /*#__PURE__*/ : run();', 'test ? a : /*#__PURE__*/ run();'],
  ['a /*#__PURE__*/ && run();', 'a && /*#__PURE__*/ run();'],
  ['a /*#__PURE__*/ + run();', 'a + /*#__PURE__*/ run();'],
  ['f(a, // core-js-disable-line\n b);', 'f(a,\n b); // core-js-disable-line'],
  ['const o = {\n// core-js-disable-next-line\na: x,\nb: y };', 'const o = { a: x,\n// core-js-disable-next-line\nb: y };'],
  ['const a = 1; // eslint-disable-line\n const b = 2;', 'const a = 1, b = 2; // eslint-disable-line'],
  ['a(); // eslint-disable-line no-console\nb();', 'a();\n// eslint-disable-line no-console\nb();'],
  ['// eslint-disable-next-line no-console\na();', '// eslint-disable-next-line no-console\n\na();'],
  ['a(); /* eslint-disable-line rule */\nb();', 'a();\n/* eslint-disable-line rule */ b();'],
]) {
  equal(fixtureOutputsAgree(before, before, moved, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(before, moved, before, comparisonOptions, 'input.mjs'), false);
}
for (const expr of ['mk(), x', 'mk() + 1']) {
  const valid = `const x = (/*#__PURE__*/ ${ expr });`;
  const invalid = `const x = /*#__PURE__*/ (${ expr });`;
  equal(fixtureOutputsAgree(valid, valid, invalid, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(valid, invalid, valid, comparisonOptions, 'input.mjs'), false);
}
for (const header of ['/*! MIT */', '/* @license MIT */', '/* @preserve notice */']) {
  const source = `${ header }\nconst v = Array.from([]);`;
  const prologue = 'import from from "@core-js/pure/actual/array/from";';
  const before = `${ header }\n${ prologue }\nconst v = from([]);`;
  const after = `${ prologue }\n${ header }\nconst v = from([]);`;
  for (const prefix of ['', '"use strict";\n', 'import "side";\n']) {
    equal(fixtureOutputsAgree(prefix + source, prefix + before, prefix + after, comparisonOptions, 'input.mjs'), false);
  }
}
for (const [source, before, after] of [
  ['Array.from /* note */ (a, b);', 'from /* note */ (a, b);', 'from(/* note */ a, b);'],
  ['Array.from(/* note */);', 'from(/* note */);', 'from() /* note */;'],
  ['(arr) /* note */ .at(0);', 'at(arr /* note */).call(arr, 0);', 'at(arr).call(arr, /* note */ 0);'],
]) {
  equal(fixtureOutputsAgree(source, before, after, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(source, before, before, comparisonOptions, 'input.mjs'), true);
}
for (const [source, moved, id = 'input.mjs'] of [
  ['y /* c */ ();', 'y() /* c */;'],
  ['a.b /* c */ ();', 'a.b() /* c */;'],
  ['new F /* c */ ();', 'new F() /* c */;'],
  ['for (/* c */ const a of xs) {}', 'for (const /* c */ a of xs) {}'],
  ['for (/* c */ const { a } of xs) {}', 'for (const /* c */ { a } of xs) {}'],
  ['for (/* c */ const a in xs) {}', 'for (const /* c */ a in xs) {}'],
  ['const [[x /* c */]] = Array.from(a);', 'const [[x] /* c */] = Array.from(a);'],
  ['const [[{ a /* c */ }]] = Array.from(x);', 'const [[{ a } /* c */]] = Array.from(x);'],
  ['const a = Array.from(x), [[b /* c */]] = y;', 'const a = Array.from(x);\nconst [[b] /* c */] = y;'],
  ['const x = Array.from(a) as Foo<Bar /* c */>;', 'const x = Array.from(a) as Foo<Bar> /* c */;', 'input.ts'],
  ['const v = <a x={Array.from(k)} y={<b p={1 /* c */} />} />;', 'const v = <a x={Array.from(k)} y={<b p={1} /* c */ />} />;', 'input.jsx'],
  ['class C { /* c */ a() { Array.from(x); } b() {} }', 'class C { a() { Array.from(x); } /* c */ b() {} }'],
  ['const v = <a b={/* c */ Array.from(x)} c={y} />;', 'const v = <a b={Array.from(x)} c={/* c */ y} />;', 'input.jsx'],
  // eslint-disable-next-line no-template-curly-in-string -- the parser input contains a template literal
  ['const v = `${/* c */ Array.from(x)}${y}`;', 'const v = `${Array.from(x)}${/* c */ y}`;'],
  ['function f() { /* c */ return Array.from(x); }', 'function f() { return /* c */ Array.from(x); }'],
  ['function f(/* c */ a, b) { Array.from(x); }', 'function f(a, /* c */ b) { Array.from(x); }'],
  ['ok ? /* c */ Array.from(x) : y;', 'ok ? Array.from(x) : /* c */ y;'],
  ['switch (k) { /* c */ case 1: Array.from(x); case 2: y(); }', 'switch (k) { case 1: Array.from(x); /* c */ case 2: y(); }'],
  ['ok && /* c */ (Array.from(x), y);', 'ok && (/* c */ Array.from(x), y);'],
  ['ok && /*#__PURE__*/ (Array.from(x), y);', 'ok && (/*#__PURE__*/ Array.from(x), y);'],
  ['target /* c */ = Array.from(xs);', 'target = /* c */ Array.from(xs);'],
  ['if (ok /* c */) Array.from(xs);', 'if (ok) /* c */ Array.from(xs);'],
  ['const o = { a: /* c */ Array.from(x), b: f(y) };', 'const o = { a: Array.from(x), b: /* c */ f(y) };'],
  ['const a = [Array.from(x), /* c */ other];', 'const a = [/* c */ Array.from(x), other];'],
]) {
  const actual = source.replace('Array.from', 'from');
  const other = moved.replace('Array.from', 'from');
  equal(fixtureOutputsAgree(source, actual, ` ${ actual }`, comparisonOptions, id), true, source);
  for (const input of [source, moved]) {
    equal(fixtureOutputsAgree(input, actual, other, comparisonOptions, id), false, input);
    equal(fixtureOutputsAgree(input, other, actual, comparisonOptions, id), false, input);
  }
}
for (const [joined, split] of [
  ['const a = Array.from(x), b = 1 /* c */;', 'const a = Array.from(x);\nconst b = 1 /* c */;'],
  ['Array.from(x), b = 1 /* c */;', 'Array.from(x);\nb = 1 /* c */;'],
]) {
  for (const tail of ['', '\nd();']) {
    const actual = joined.replace('Array.from', 'from') + tail;
    const other = split.replace('Array.from', 'from') + tail;
    equal(fixtureOutputsAgree(joined + tail, actual, other, comparisonOptions, 'input.mjs'), true);
    equal(fixtureOutputsAgree(joined + tail, other, actual, comparisonOptions, 'input.mjs'), true);
  }
}
const typedCall = '((f || g)<T>)(/* c */ Array.from(x));';
equal(fixtureOutputsAgree(typedCall, typedCall.replace('Array.from', 'from'), '(f || g)<T>(/* c */ from(x));', comparisonOptions, 'input.ts'), true);
const prologue = 'import from from "@core-js/pure/actual/array/from";';
const declaration = 'export function read() { return from([]); }';
const annotation = '/*#__NO_SIDE_EFFECTS__*/';
const annotatedFunction = `${ annotation }\nexport function read() { return Array.from([]); }`;
const beforeImport = [annotation, prologue, declaration].join('\n');
const beforeFunction = [prologue, annotation, declaration].join('\n');
equal(fixtureOutputsAgree(annotatedFunction, beforeFunction, beforeImport, comparisonOptions, 'input.mjs'), false);
const license = '/*! MIT */';
const licensed = `"use strict";\n${ license }\n${ declaration }`;
const helpers = `"use strict";\n${ prologue }\n`;
equal(fixtureOutputsAgree(licensed, `${ helpers }var _ref;\n${ license }\n${ declaration }`, `${ helpers }${ license }\nvar _ref;\n${ declaration }`, comparisonOptions, 'input.mjs'), false);
const mixed = '/*! @license MIT\n * @jsx h\n * core-js-disable-next-line\n */\nexport const tag = <div />;\n';
const lowered = `/*@jsx h*/\n${ mixed }`;
function statement(expr) { return `export function f(a) { return ${ expr }; }`; }
for (const [source, first, second] of [
  ['a.includes(/* arg */ 1, 2)', 'inc(a).call(a, /* arg */ 1, 2)', 'inc(a).call(a, 1, /* arg */ 2)'],
  ['a.flat(/* arg */)', '/* arg */ flat(a).call(a)', 'flat(a).call(a) /* arg */'],
]) {
  equal(fixtureOutputsAgree(mixed + statement(source), lowered + statement(first), lowered + statement(second), comparisonOptions, 'input.jsx'), false);
}
const annotated = 'const result = /*#__PURE__*/ /* keep */ fn();';
equal(fixtureOutputsAgree(annotated, annotated, annotated.replace('fn()', '(fn())'), comparisonOptions, 'input.mjs'), true);
const calls = 'use([/* @__PURE__ */ f(), g()]);';
const movedCall = 'use([f(), /* @__PURE__ */ g()]);';
const originalCalls = `[3].at(0); ${ calls }`;
const rewritten = 'import at from "@core-js/pure/actual/instance/at"; at([3]).call([3], 0); ';
equal(fixtureOutputsAgree(originalCalls, rewritten + calls, rewritten + movedCall, comparisonOptions, 'input.mjs'), false);
const withNestedCall = 'consume(Array.from([]), f(/* note */ a, b));';
const loweredCall = 'import from from "@core-js/pure/actual/array/from"; consume(from([]), f(/* note */ a, b));';
equal(fixtureOutputsAgree(withNestedCall, loweredCall, loweredCall.replace('/* note */ a, b', 'a, /* note */ b'), comparisonOptions, 'input.mjs'), false);
for (const [joined, split] of [
  ['const a = 1, b = f(/* note */ x, y);', 'const a = 1;\nconst b = f(/* note */ x, y);'],
  ['a(), f(/* note */ x, y);', 'a();\nf(/* note */ x, y);'],
]) {
  const moved = split.replace('/* note */ x, y', 'x, /* note */ y');
  for (const [actual, baseline] of [[joined, split], [split, joined]]) {
    equal(fixtureOutputsAgree(joined, actual, baseline, comparisonOptions, 'input.mjs'), true);
  }
  equal(fixtureOutputsAgree(joined, joined, moved, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(joined, moved, joined, comparisonOptions, 'input.mjs'), false);
}
const twinBranches = 'const r = Array.from(o) ? box./* note */item : box.item;';
const loweredBranches = twinBranches.replace('Array.from', 'from');
const switchedBranch = 'const r = from(o) ? box.item : box./* note */item;';
equal(fixtureOutputsAgree(twinBranches, loweredBranches, switchedBranch, comparisonOptions, 'input.mjs'), false);
const leadingBinding = 'const /* note */ result = f(x);';
equal(fixtureOutputsAgree(leadingBinding, leadingBinding, 'const result = f(/* note */ x);', comparisonOptions, 'input.mjs'), false);
const originalFrom = 'Array.from(/* note */ input, convert);';
const importedFrom = '_Array$from(/* note */ input, convert);';
const movedArgument = '_Array$from(input, /* note */ convert);';
equal(fixtureOutputsAgree(originalFrom, importedFrom, movedArgument, comparisonOptions, 'input.mjs'), false);
equal(fixtureOutputsAgree(originalFrom, movedArgument, importedFrom, comparisonOptions, 'input.mjs'), false);
const originalKey = "const { [(/*#__PURE__*/ effect(), 'from')]: from } = Array;";
for (const [input, left, right] of [
  ['arr /* c */ .at(0)', 'at(arr /* c */).call(arr, 0)', 'at(arr).call(arr, /* c */ 0)'],
  ['arr.at(/* c */ 0)', 'at(arr).call(arr /* c */, 0)', 'at(arr).call(arr, /* c */ 0)'],
  ['const x = arr.flat(/* c */)', 'const /* c */ x = flat(arr).call(arr)', 'const x = flat(arr).call(arr) /* c */'],
  ['f(arr.flat(/* c */), x)', 'f(flat(arr).call(arr) /* c */, x)', 'f(flat(arr).call(arr), /* c */ x)'],
  ['(x ? /* c */ Array.from(y) : z);', '(x ? /* c */ from(y) : z);', '(x ? from(y) : /* c */ z);'],
  ['for (let a = Array.from(b); /* c */ t; a++) {}', 'for (let a = from(b); /* c */ t; a++) {}', 'for (let a = from(b); t; /* c */ a++) {}'],
  ['for (a = Array.from(b), /* c */ x = 1;;) {}', 'for (a = from(b), /* c */ x = 1;;) {}', 'for (/* c */ a = from(b), x = 1;;) {}'],
  ['const x = (/*#__NO_SIDE_EFFECTS__*/ () => 1, y);', 'const x = (/*#__NO_SIDE_EFFECTS__*/ () => 1, y);', 'const x = /*#__NO_SIDE_EFFECTS__*/ (() => 1, y);'],
  [
    'const f = c ? /*@__NO_SIDE_EFFECTS__*/ () => Array.from(x) : () => 2;',
    'const f = c ? /*@__NO_SIDE_EFFECTS__*/ () => from(x) : () => 2;',
    'const f = c ? () => from(x) : /*@__NO_SIDE_EFFECTS__*/ () => 2;',
  ],
]) {
  equal(fixtureOutputsAgree(input, left, right, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(input, right, left, comparisonOptions, 'input.mjs'), false);
}
const emptyChain = 'arr.flat(// keep\n).at(0);';
const innerTail = 'at(ref = flat(arr).call(arr // keep\n)).call(ref, 0);';
const outerTail = 'at(ref = flat(arr).call(arr) // keep\n).call(ref, 0);';
equal(fixtureOutputsAgree(emptyChain, innerTail, outerTail, comparisonOptions, 'input.mjs'), true);

const annotatedCall = 'const from = (/*#__PURE__*/ effect(), _Array$from);';
const annotatedBinding = 'const /*#__PURE__*/ from = (effect(), _Array$from);';
equal(fixtureOutputsAgree(originalKey, annotatedBinding, annotatedCall, comparisonOptions, 'input.mjs'), false);
const bindingNote = 'const { /* first */ x, y } = source;';
equal(fixtureOutputsAgree(bindingNote, bindingNote, 'const { x, /* first */ y } = source;', comparisonOptions, 'input.mjs'), false);
for (const [directive, moved] of [
  ['[3].at(0); // core-js-disable-line\n[2].flat();', '[3].at(0);\n// core-js-disable-line\n[2].flat();'],
  ['// core-js-disable-next-line\n[3].at(0);', '// core-js-disable-next-line\n\n[3].at(0);'],
]) {
  equal(fixtureOutputsAgree(directive, directive, moved, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(directive, moved, directive, comparisonOptions, 'input.mjs'), false);
}
for (const [split, joined] of [
  ['// core-js-disable-next-line\nconst a = 1;\nconst b = arr.includes(1);', '// core-js-disable-next-line\nconst a = 1, b = arr.includes(1);'],
  ['const a = 1; // core-js-disable-line\nconst b = arr.includes(1);', 'const a = 1, b = arr.includes(1); // core-js-disable-line'],
  ['// core-js-disable-next-line\na();\narr.includes(1);', '// core-js-disable-next-line\na(), arr.includes(1);'],
]) {
  equal(fixtureOutputsAgree(split, split, joined, comparisonOptions, 'input.mjs'), false);
  equal(fixtureOutputsAgree(split, joined, split, comparisonOptions, 'input.mjs'), false);
}
const optedSequence = '// core-js-disable-next-line\n(before(), ({ x } = value), finish());\nafter();';
const splitSequence = '// core-js-disable-next-line\nbefore();\n// core-js-disable-next-line\n({ x } = value);\n// core-js-disable-next-line\nfinish();\nafter();';
equal(fixtureOutputsAgree(optedSequence, optedSequence, splitSequence, comparisonOptions, 'input.mjs'), true);
for (const moved of [
  splitSequence.replace('// core-js-disable-next-line\nfinish();', 'finish();'),
  splitSequence.replace('after();', '// core-js-disable-next-line\nafter();'),
]) equal(fixtureOutputsAgree(optedSequence, optedSequence, moved, comparisonOptions, 'input.mjs'), false);
for (const callback of ['before(() => { work(); })', '(function () { work(); }())']) {
  const input = optedSequence.replace('before()', callback);
  const output = splitSequence.replace('before()', callback);
  equal(fixtureOutputsAgree(input, input, output, comparisonOptions, 'input.mjs'), true);
  equal(fixtureOutputsAgree(input, input, output.replace('// core-js-disable-next-line\nfinish();', 'finish();'), comparisonOptions, 'input.mjs'), false);
}
const optOut = '// core-js-disable-next-line\ncall(1);\nread();';
const reprinted = '// core-js-disable-next-line\n// core-js-disable-next-line\ncall(1);\nread();';
for (const source of [optOut, optOut.replaceAll('\n', '\r\n')]) {
  equal(fixtureOutputsAgree(source, optOut, reprinted, comparisonOptions, 'input.mjs'), true);
}
const extraOptOut = optOut.replace('read();', '// core-js-disable-next-line\nread();');
equal(fixtureOutputsAgree(optOut, optOut, extraOptOut, comparisonOptions, 'input.mjs'), false);
const optedArgument = 'run(\n// core-js-disable-next-line\nfirst(),\nsecond());';
equal(fixtureOutputsAgree(optedArgument, optedArgument, optedArgument.replace('second()', '// core-js-disable-next-line\nsecond()'), comparisonOptions, 'input.mjs'), false);
for (const plugins of [comparisonOptions.plugins, [...comparisonOptions.plugins, '@babel/plugin-syntax-decorators']]) {
  const withImport = 'import "core-js/modules/es.array.at"; ';
  equal(fixtureOutputsAgree('x();', withImport, `${ withImport }x();`, { plugins }, 'input.ts'), false);
  equal(fixtureOutputsAgree('x();', 'x();', 'y();', { plugins }, 'input.ts'), false);
}
for (const [options, specifier] of [
  [{ package: 'my-polyfills' }, 'my-polyfills/modules/es.array.at'],
  [{ additionalPackages: ['other-polyfills'] }, 'other-polyfills/actual/array/at'],
  [{ absoluteImports: true }, '<CWD>/packages/core-js/actual/array/at.js'],
]) {
  const opts = { plugins: [['@core-js', { method: 'usage-global', ...options }]] };
  const load = `import "${ specifier }";\n`;
  const source = '// header\nread();';
  const after = load + source;
  const before = source.replace('read();', `${ load }read();`);
  equal(fixtureOutputsAgree(source, before, after, opts, 'input.mjs'), true);
  equal(fixtureOutputsAgree(after, before, after, opts, 'input.mjs'), false);
  const local = `function f(require) { /* call */ require("${ specifier }"); read(); }`;
  const moved = `function f(require) { require("${ specifier }"); /* call */ read(); }`;
  equal(fixtureOutputsAgree(local, local, moved, opts, 'input.mjs'), false);
}
const absoluteOptions = { plugins: [['@core-js', { method: 'usage-pure', absoluteImports: true }], '@babel/plugin-transform-arrow-functions'] };
for (const pkg of ['core-js', 'core-js-pure']) {
  const withImport = `import "<CWD>/packages/${ pkg }/actual/array/from.js"; x();`;
  equal(fixtureOutputsAgree('x();', 'x();', withImport, absoluteOptions, 'input.js'), false);
  equal(fixtureOutputsAgree('x();', withImport, withImport.replace('x();', 'z();'), absoluteOptions, 'input.js'), true);
}
throws(() => fixtureOutputsAgree(authoredSource, 'const = ;', authoredSource, comparisonOptions, 'input.ts'), /does not parse/u);
throws(() => fixtureOutputsAgree('a();', 'a();', 'export (', comparisonOptions, 'input.js'), /does not parse/u);
equal(
  fixtureOutputsAgree(
    'const x = 1 as number;',
    'var _at = require("@core-js/pure/actual/instance/at"); const x = 1 as number;',
    'import _at from "@core-js/pure/actual/instance/at"; const x = 1 as number;',
    comparisonOptions,
    'input.cts',
  ),
  false,
);

// Phase imports are syntax, not lines or arbitrary strings containing a package path.
// Keep package names distinct: a global entry cannot stand in for its pure counterpart.
const phaseImportsSource = `/* prefix */ import 'core-js/modules/es.array.at'; import 'core-js/modules/es.array.includes';
import {
  default as at
} from '@core-js/pure/actual/array/instance/at';
require('core-js/modules/es.array.at'); await import('core-js/modules/es.promise.constructor');
export { default as from } from '@core-js/pure/actual/array/from';
import old = require('@core-js/pure/actual/map');
const text = 'import "core-js/modules/fake"'; // require('core-js/modules/comment')
object.require('core-js/modules/member'); import 'another-package';
function consume(require) { return require('not-a-dependency'); }
function nested({ require: load }) { return (require)(('wrapped')); }
import 'core-js/actual/map'; import '/vendor/core-js/modules/es.array.at.js';
require('polyfill-alias/actual/array/at');
`;
// eslint-disable-next-line node/no-sync -- same parser as the fixture gate
deepEqual(importSources(parseSync('input.ts', phaseImportsSource).program), [
  '/vendor/core-js/modules/es.array.at.js',
  '@core-js/pure/actual/array/from',
  '@core-js/pure/actual/array/instance/at',
  '@core-js/pure/actual/map',
  'another-package',
  'core-js/actual/map',
  'core-js/modules/es.array.at',
  'core-js/modules/es.array.includes',
  'core-js/modules/es.promise.constructor',
  'polyfill-alias/actual/array/at',
  'wrapped',
]);

const packages = parseFixture('input.js', "import 'core-js'; import '@core-js/pure'; import 'core-js-fake'; import '@core-js/pure-x';");
deepEqual(coreJSImports(packages.program), ['@core-js/pure', 'core-js']);
// Declaration-level type-only imports/exports and ambient modules are not runtime loads;
// inline `{ type X }` specifiers remain runtime loads under verbatimModuleSyntax / Node type stripping.
{
  const typeOnlySource = `
    import type Map from "@core-js/pure/actual/map";
    import type * as NS from "@core-js/pure/actual/global-this";
    import type {} from "core-js/actual/array/from";
    export type { default as WeakMap } from "@core-js/pure/actual/weak-map";
    export type * from "@core-js/pure/actual/symbol";
    import type legacy = require("@core-js/pure/actual/url");
    declare module "ambient-pkg" { import "core-js/actual/array/flat"; }
    import { type default as Set, type Promise } from "@core-js/pure/actual/set";
    export { type default as WeakSet } from "@core-js/pure/actual/weak-set";
    import { type Foo, default as live } from "@core-js/pure/actual/array/of";
    import "core-js/modules/es.array.at";
  `;
  const parsedTypes = parseFixture('input.ts', typeOnlySource);
  deepEqual(importSources(parsedTypes.program, 'input.ts'), [
    '@core-js/pure/actual/array/of',
    '@core-js/pure/actual/set',
    '@core-js/pure/actual/weak-set',
    'core-js/modules/es.array.at',
  ]);
  deepEqual(coreJSImports(parsedTypes.program, 'input.ts'), [
    '@core-js/pure/actual/array/of',
    '@core-js/pure/actual/set',
    '@core-js/pure/actual/weak-set',
    'core-js/modules/es.array.at',
  ]);
  // Machine-path normalization still sees type-only specifiers flagged with `typeOnly: true`.
  const allEntries = moduleSpecifierEntries(parsedTypes.program, 'input.ts');
  equal(allEntries.filter(entry => entry.typeOnly).length, 7);
  equal(allEntries.filter(entry => !entry.typeOnly).length, 4);
  // Adding a runtime value import of the same module as a type-only import must change phase parity.
  const onlyType = parseFixture('input.ts', 'import type g from "@core-js/pure/actual/global-this";');
  const withValue = parseFixture('input.ts', 'import g from "@core-js/pure/actual/global-this";');
  equal(phaseImportVerdict('type-only-delta', importSources(onlyType.program, 'input.ts'), importSources(withValue.program, 'input.ts')).status, 'failed');
}
for (const [code, expected] of [
  ["with (require('outside')) { require('inside'); }", ['outside']],
  ["{ const require = load; require('local'); } require('host');", ['host']],
  ["require('host'); var require = wrap(require); require('custom'); module.exports = 1;", ['host']],
  ["var require; require('host');", ['host']],
  ["function f(x=require('host')) { var require = custom; require('local'); }", ['host']],
  ["(0, require)('host'); require = load; require('custom');", ['host']],
  // eslint-disable-next-line no-template-curly-in-string -- the interpolated source is not a static dependency
  ['import(`one`); require(`two`); require(`unknown-${name}`);', ['one', 'two']],
]) deepEqual(importSources(parseFixture('input.cjs', code).program, 'input.cjs'), expected);

const recordedPhaseDifference = new Map([['fixture', { added: ['extra'], missing: ['lost'] }]]);
for (const [name, expected, actual, status] of [
  ['plain', ['a', 'b'], ['b', 'a', 'a'], 'passed'],
  ['plain', ['a'], [], 'failed'],
  ['plain', [], ['extra'], 'failed'],
  ['fixture', ['lost'], ['extra'], 'known'],
  ['fixture', ['lost'], ['extra', 'new'], 'failed'],
  ['fixture', ['lost'], [], 'failed'],
  ['fixture', ['same'], ['same'], 'stale'],
]) equal(phaseImportVerdict(name, expected, actual, recordedPhaseDifference).status, status);

// These doubles test orchestration, not transformer semantics: post must receive the
// exact pre result on the same object/id, including empty code and a null pre result.
for (const pre of [null, { code: '' }, { code: 'changed' }]) {
  for (const post of [null, { code: 'final' }]) {
    const seen = [];
    const plugin = { transform(code, id, pass) {
      equal(this, plugin);
      seen.push([code, id, pass]);
      return pass === 'pre' ? pre : post;
    } };
    equal(transformPrePost(plugin, 'source', 'file.ts'), post ?? pre);
    deepEqual(seen, [['source', 'file.ts', 'pre'], [pre?.code ?? 'source', 'file.ts', 'post']]);
  }
}
for (const failurePass of ['pre', 'post']) {
  const seen = [];
  throws(() => transformPrePost({ transform(code, id, pass) {
    seen.push(pass);
    if (pass === failurePass) throw new Error('phase failure');
    return null;
  } }, 'source', 'file.ts'), /phase failure/);
  deepEqual(seen, failurePass === 'pre' ? ['pre'] : ['pre', 'post']);
}

function identity(source, original = '') {
  // eslint-disable-next-line node/no-sync -- fixture comparisons use the synchronous parser
  const parsed = parseSync('input.ts', source, { sourceType: 'module' });
  equal(parsed.errors.filter(error => error.severity === 'Error').length, 0);
  const before = JSON.stringify(parsed.program);
  const normalized = strip(parsed.program, original);
  equal(JSON.stringify(parsed.program), before); // Comment-placement checks still need the original tree.
  equal(JSON.stringify(strip(parsed.program.body)), JSON.stringify(strip(structuredClone(parsed.program.body))));
  return JSON.stringify([normalized, commentSignature(parsed.comments)]);
}

for (const [left, right] of [
  ['const a = f(), b = g();', 'const a = f(); const b = g();'],
  ['function f() { let a = x(), b = y(); }', 'function f() { let a = x(); let b = y(); }'],
  ['a(), b();', 'a(); b();'],
  ['(a(), (b(), c()));', 'a(); b(); c();'],
  ['name = method; ({ [key]: value } = source);', '(name = method, { [key]: value } = source);'],
  ['switch (x) { case 1: a(), b(); }', 'switch (x) { case 1: a(); b(); }'],
  ['function f() { var _ref2, _ref; use(_ref, _ref2); }', 'function f() { var _ref, _ref2; use(_ref, _ref2); }'],
  [
    'function f() { var _ref3, _ref2; const a = f(_ref2), b = g(_ref3); }',
    'function f() { var _ref2, _ref3; const a = f(_ref2); const b = g(_ref3); }',
  ],
  ['const _ref = f(); use(_ref);', 'const _ref2 = f(); use(_ref2);'],
  ['const _unused = f(); use(_unused);', 'const _unused2 = f(); use(_unused2);'],
  ['let _ref = 1, _unused = 2; use(_ref, _unused);', 'let _ref2 = 1, _unused2 = 2; use(_ref2, _unused2);'],
  [
    'function f(_ref) { return _ref; } function g(_ref) { return _ref; }',
    'function f(_ref2) { return _ref2; } function g(_ref3) { return _ref3; }',
  ],
  ['let _ref = 0; _ref = f(); use(_ref);', 'let _ref2 = 0; _ref2 = f(); use(_ref2);'],
  ['const _ref = 1; use(object[_ref]);', 'const _ref2 = 1; use(object[_ref2]);'],
  [
    'declare function f([x]?: number[]): void; const a = x(), b = y();',
    'declare function f([x]?: number[]): void; const a = x(); const b = y();',
  ],
]) equal(identity(left), identity(right));

for (const [left, right] of [
  ['const a = f(), b = g();', 'const b = g(); const a = f();'],
  ['first = f(), second = g();', 'second = g(); first = f();'],
  ['let a = b, b = 1;', 'let b = 1; let a = b;'],
  ['for (let a = f(), b = g();;) {}', 'for (let a = f();;) { let b = g(); }'],
  ['if (c) var a = f(), b = g();', 'if (c) { var a = f(); var b = g(); }'],
  ['("use strict", f());', '"use strict"; f();'],
  ['(o.m)();', '(0, o.m)();'],
  ['let a = 1; { let b = 2; use(a, b); }', 'let a = 1, b = 2; { use(a, b); }'],
  [
    'function f() { var _ref = a(), _ref2 = b(); return [_ref, _ref2]; }',
    'function f() { var _ref2 = b(), _ref = a(); return [_ref, _ref2]; }',
  ],
  [
    'function f() { var _ref, _ref2; _ref = a(); _ref2 = b(); return [_ref, _ref2]; }',
    'function f() { var _ref, _ref2; _ref = a(); _ref2 = b(); return [_ref2, _ref]; }',
  ],
  ['function f() { var b, a; use(a, b); }', 'function f() { var a, b; use(a, b); }'],
  ['function f() { var _ref; { use(_ref); } }', 'function f() { { var _ref; use(_ref); } }'],
  ['(0, object).member;', 'object.member;'],
  ['a(), b(); // keep', 'a(); b();'],
  ['/* first */ a(), /* second */ b();', '/* second */ a(); /* first */ b();'],
  ['const a = f(_ref), b = g(_ref2);', 'const a = f(_ref2), b = g(_ref2);'],
  ['var _ref, _ref2; const a = f(_ref), b = g(_ref2);', 'var _ref, _ref2; const a = f(_ref2), b = g(_ref2);'],
  ['a(_ref), b(_ref2);', 'a(_ref2), b(_ref2);'],
  ['const _ref = f(), a = _ref, _ref2 = g(), b = _ref2;', 'const _ref = f(), a = _ref, _ref2 = g(), b = _ref;'],
  ['const _ref = 1; function f(_ref2) { return () => _ref; }', 'const _ref = 1; function f(_ref2) { return () => _ref2; }'],
  ['object._ref;', 'object._ref2;'],
  ['const object = { _ref: 1 };', 'const object = { _ref2: 1 };'],
  ['import { _ref as x } from "m";', 'import { _ref2 as x } from "m";'],
  ['const _ref = 1; export { _ref };', 'const _ref2 = 1; export { _ref2 };'],
  ['const _ref = 1; type X = N._ref;', 'const _ref2 = 1; type X = N._ref2;'],
  ['const _ref = 1; const object = { _ref };', 'const _ref2 = 1; const object = { _ref2 };'],
  ['_ref;', '_ref2;'],
  ['var _unused, _unused2; use(_unused, _unused2);', 'var _unused, _unused2; use(_unused2, _unused2);'],
  [
    'const _ref = 1; declare function f([x]?: number[]): void; use(_ref);',
    'const _ref2 = 1; declare function f([x]?: number[]): void; use(_ref2);',
  ],
  [
    'const _ref = 1; function f() { type F = ([x]?: number[]) => void; } use(_ref);',
    'const _ref2 = 1; function f() { type F = ([x]?: number[]) => void; } use(_ref2);',
  ],
]) notEqual(identity(left), identity(right));

// Public and authored names stay observable even with a generated-looking spelling.
for (const [left, right] of [
  ['export const _ref = 1;', 'export const _ref2 = 1;'],
  ['export const { value: _ref } = x;', 'export const { value: _ref2 } = x;'],
  ['let _ref = 1; (eval)("_ref");', 'let _ref2 = 1; (eval)("_ref");'],
  ['export default function _ref() {}', 'export default function _ref2() {}'],
  ['export default class _ref {}', 'export default class _ref2 {}'],
  ['const _ref = () => 1; use(_ref.name);', 'const _ref2 = () => 1; use(_ref2.name);'],
  ['let _ref; _ref = class {}; use(_ref.name);', 'let _ref2; _ref2 = class {}; use(_ref2.name);'],
]) notEqual(identity(left), identity(right));
const authored = 'function f(_ref) { return _ref; }';
notEqual(identity(authored, authored), identity(authored.replaceAll('_ref', '_ref2'), authored));
notEqual(identity('String.raw`a\\x62`'), identity('String.raw`ab`'));
const shorthand = '({ __proto__ })';
const setter = '({ __proto__: __proto__ })';
notEqual(identity(shorthand), identity(setter));
equal(identity('({ x })'), identity('({ x: x })'));
equal(identity('const { __proto__ } = x;'), identity('const { __proto__: __proto__ } = x;'));
const proto = { field: 1 };
// eslint-disable-next-line id-match -- this binding exercises the shorthand spelling.
function objectLiteral(__proto__) { return [{ __proto__ }, { __proto__: __proto__ }]; }
const [own, inherited] = objectLiteral(proto);
equal(Object.getPrototypeOf(own), Object.prototype);
equal(Object.hasOwn(own, '__proto__'), true);
equal(Object.getPrototypeOf(inherited), proto);
equal(Object.hasOwn(inherited, '__proto__'), false);

// Each binding's sites are collected once, even when many references resolve to it.
const { set } = WeakMap.prototype;
let bindingSites = 0;
/* eslint-disable no-extend-native -- synchronous complexity probe; restored in finally */
try {
  WeakMap.prototype.set = function (key, value) {
    if (key?.type === 'Identifier' && value?.identifierPath) bindingSites++;
    return set.call(this, key, value);
  };
  identity(`let _ref = 0; use(${ Array(128).fill('_ref').join(',') });`);
} finally {
  WeakMap.prototype.set = set;
}
/* eslint-enable no-extend-native -- end of synchronous probe */
ok(bindingSites > 0);
ok(bindingSites <= 256);

// OVERWRITE must record a `-unplugin` side-channel file even when Babel has no baseline file,
// and drop it once an identical base file exists.
{
  const tempDir = await createTestDirectory('unplugin-sidechannel-');
  try {
    const fixtureDir = path.join(tempDir, 'warn-without-base');
    await fs.ensureDir(fixtureDir);
    await fs.writeFile(path.join(fixtureDir, 'input.mjs'), 'export const r = [1].at(0);\n');
    await fs.writeFile(path.join(fixtureDir, 'output.mjs'), 'import "core-js/modules/es.array.at";\nexport const r = [1].at(0);\n');
    await fs.writeFile(path.join(fixtureDir, 'options.json'), JSON.stringify({
      plugins: [['@core-js', { method: 'usage-global', version: '4.0', targets: { ie: 11 }, bundler: 'unknown-bundler' }]],
    }));
    const fixturesRoot = path.resolve(import.meta.dirname, '../transpiler-fixtures');
    const relSubtree = path.relative(fixturesRoot, tempDir).replaceAll(path.sep, '/');
    const nodePath = process.execPath.replaceAll(path.sep, '/');
    const zxCli = fileURLToPath(import.meta.resolve('zx/cli')).replaceAll(path.sep, '/');
    // Strip shard env vars so an inherited FIXTURE_SHARD cannot bypass the temporary subtree and overwrite repo fixtures.
    const baseEnv = { ...process.env };
    delete baseEnv.FIXTURE_SHARD;
    delete baseEnv.FIXTURE_SUBTREE;
    delete baseEnv.FIXTURE_SHARD_INPUT;
    function runIndex(extraEnv) {
      const env = { ...baseEnv, ...extraEnv };
      return $({ cwd: import.meta.dirname, env, quiet: true, timeout: 120_000 })`${ nodePath } ${ zxCli } -- ./index.mjs ${ relSubtree }`;
    }
    await runIndex({ OVERWRITE: '1' });
    const variantFile = path.join(fixtureDir, 'warnings-unplugin.txt');
    ok(await fs.pathExists(variantFile), 'OVERWRITE writes warnings-unplugin.txt without a Babel baseline');
    const written = (await fs.readFile(variantFile, 'utf8')).trim();
    ok(written.includes('unknown-bundler'), 'warnings-unplugin.txt contains the emitted warning');
    await runIndex({ OVERWRITE: '' });
    await fs.writeFile(path.join(fixtureDir, 'warnings.txt'), 'different babel warning\n');
    await runIndex({ OVERWRITE: '1' });
    ok(await fs.pathExists(variantFile), 'OVERWRITE keeps warnings-unplugin.txt when warnings.txt differs');
    await fs.writeFile(path.join(fixtureDir, 'warnings.txt'), `${ written }\n`);
    await runIndex({ OVERWRITE: '1' });
    equal(await fs.pathExists(variantFile), false, 'OVERWRITE removes warnings-unplugin.txt once warnings.txt matches');
  } finally {
    try {
      await fs.remove(tempDir);
    } catch (error) {
      console.error(error);
    }
  }
}

echo(chalk.green('fixture-output-normalization: statement lists and temporary bindings passed'));
