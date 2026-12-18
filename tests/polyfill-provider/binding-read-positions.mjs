// Binding reads keep their lexical position through type and class-alias queries.
import { createChecker } from './harness.mjs';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { closestVisibleNativeBinding, createEstreeAdapter, withoutPhantomDeclarationViolations } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { initializerReachesRead, unwrittenLocalIsUndefined, varScopeBlockOfBinding } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';

const { runBoth, check, finish } = createChecker('binding-read-positions');
function visibleBinding(scope, name, path) {
  const binding = closestVisibleNativeBinding(scope, name, path);
  return binding && withoutPhantomDeclarationViolations(binding);
}
const bodies = [
  ["const key = 'slot'; const box = { [key]: 'abc' }; const result = box.slot;", 'string'],
  ["const key = 'slot'; const { [key]: result } = { slot: 'abc' };", 'string'],
  ["const key = 'slot'; let held; ({ [key]: held } = { slot: 'abc' }); const result = held;", 'string'],
  ["const key = 'slot'; let held; ({ outer: { [key]: held } } = { outer: { slot: 'abc' } }); const result = held;", 'string'],
  ["function key() { return 'slot'; } const box = { [key()]: 'abc' }; const result = box.slot;", 'string'],
  ["class C { value = 'abc'; } const c = new C(); const result = c.value;", 'string'],
  ["class Base { value = 'abc'; } const Parent = Base; class C extends Parent {} const result = new C().value;", 'string'],
  ["const box = { get value() { return ['abc']; } }; const result = box.value;", 'Array'],
];
for (const [host, wrap] of [
  ['module', body => body],
  ['static', body => `class Outer { static { ${ body } } }`],
  ['namespace', body => `namespace Outer { ${ body } }`],
]) for (const [body, expected] of bodies) {
  runBoth(`${ host }/${ body }`, `export {}; ${ wrap(body) }`, (parser, program, label) => {
    const target = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result');
    const read = target ? target.get('init')
      : parser.pickPath(program, 'Identifier', p => p.node.name === 'result');
    let contextual = 0;
    const resolver = parser.makeResolver({
      getScopeBinding(scope, name, path) {
        const binding = closestVisibleNativeBinding(scope, name, path);
        if (binding && varScopeBlockOfBinding(binding)) {
          if (!path) return null;
          contextual++;
        }
        return binding && withoutPhantomDeclarationViolations(binding);
      },
    });
    const type = resolver.resolveNodeType(read);
    check(label, type ? type.primitive ? type.type : type.constructor : null, expected);
    if (host !== 'module' && !body.startsWith('const box =')) check(`${ label }/position`, contextual > 0, true);
  });
}
for (const declaration of [
  "{ var key = 'slot'; }",
  "try { var key = 'slot'; } finally {}",
  "label: { var key = 'slot'; }",
  "for (var key = 'slot';;) break;",
  "switch (1) { case 1: var key = 'slot'; }",
]) runBoth(
  declaration,
  `function read() { ${ declaration } const box = { [key]: 'abc' }; const result = box.slot; }`,
  (parser, program, label) => {
    const target = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result');
    const type = parser.makeResolver({ getScopeBinding: (scope, name, path) => visibleBinding(scope, name, path) }).resolveNodeType(target.get('init'));
    check(label, type?.primitive ? type.type : type?.constructor, 'string');
  },
);
for (const [label, source, expected] of [
  ['static outside', "const key = 'slot'; class C { static { const key = 'other'; } } const box = { [key]: 'abc', other: [] }; const result = box.slot;", 'string'],
  ['namespace outside', "const key = 'slot'; namespace N { const key = 'other'; } const box = { [key]: 'abc', other: [] }; const result = box.slot;", 'string'],
  ['initializer scope', "const key = 'slot'; const box = { [key]: 'abc' }; class C { static { const key = 'other'; const result = box.slot; } }", 'string'],
  ['initializer static scope', "class C { static { const key = 'slot'; const box = { [key]: 'abc' }; { const key = 'other'; const result = box.slot; } } }", 'string'],
  ['late key', '// @ts-expect-error the key is intentionally read before its initialization\n'
    + "const box = { [key]: 'abc', other: [] }; const key = 'other'; const result = box.other;", 'Array'],
]) runBoth(label, `export {}; ${ source }`, (parser, program, testName) => {
  const target = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result');
  const type = parser.makeResolver({ getScopeBinding: (scope, name, path) => visibleBinding(scope, name, path) }).resolveNodeType(target.get('init'));
  check(testName, type ? type.primitive ? type.type : type.constructor : null, expected);
});
runBoth('context lifetime', `export {};
class First { static { const key = 'slot'; const box = { [key]: 'abc' }; const a = box.slot; } }
class Second { static { const key = 'items'; const box = { [key]: [1] }; const b = box.items; } }
`, (parser, program, label) => {
  let fail = true;
  const resolver = parser.makeResolver({
    getScopeBinding(scope, name, path) {
      if (fail && name === 'box') {
        fail = false;
        throw new Error('lookup failure');
      }
      return visibleBinding(scope, name, path);
    },
  });
  const a = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'a').get('init');
  const b = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'b').get('init');
  let message;
  try {
    resolver.resolveNodeType(a);
  } catch (error) {
    message = error.message;
  }
  check(`${ label }/error`, message, 'lookup failure');
  for (const [name, read, expected] of [['b', b, 'Array'], ['a', a, 'string'], ['b cached', b, 'Array']]) {
    const type = resolver.resolveNodeType(read);
    check(`${ label }/${ name }`, type ? type.primitive ? type.type : type.constructor : null, expected);
  }
});
for (const [parameter, value] of [
  ['value: ReturnType<typeof convert>', 'value'],
  ['value: ReturnType<typeof convert> = [1]', 'value'],
  ['...values: ReturnType<typeof convert>[]', 'values[0]'],
  ['value: ReturnType<typeof convert>', 'null! as typeof value'],
  ['box: { value: ReturnType<typeof convert> }', 'null! as typeof box.value'],
  ['box: { read(): ReturnType<typeof convert> }', 'null! as ReturnType<typeof box.read>'],
  ['[value]: ReturnType<typeof convert>[]', 'value'],
  ['[value]: ReturnType<typeof convert>[] = [[1]]', 'value'],
  ['{ value }: { value: ReturnType<typeof convert> }', 'value'],
  ['{ value }: { value: ReturnType<typeof convert> } = { value: [1] }', 'value'],
]) {
  runBoth(`annotation overload scope/${ parameter }`, `export {};
declare function convert(value: number): number[];
function read(${ parameter }) {
  function convert(input: string) { return input; }
  const result = ${ value };
}`, (parser, program, label) => {
    const read = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result').get('init');
    const type = parser.makeResolver({ getScopeBinding: visibleBinding }).resolveNodeType(read);
    check(label, type?.primitive ? type.type : type?.constructor, 'Array');
  });
}
for (const [name, body] of [
  ['parameter-property', 'class Box { constructor(public value: ReturnType<typeof convert>) { function convert(x: string) { return x; } const result = value; } }'],
  [
    'parameter-property-default',
    `class Box { constructor(public value: ReturnType<typeof convert> = [1]) {
  function convert(x: string) { return x; } const result = value;
} }`,
  ],
  ['method-default', 'class Box { read(value: ReturnType<typeof convert> = [1]) { function convert(x: string) { return x; } const result = value; } }'],
]) {
  runBoth(name, `export {}; declare function convert(x: number): number[]; ${ body }`, (parser, program, label) => {
    const read = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result').get('init');
    const type = parser.makeResolver({ getScopeBinding: visibleBinding }).resolveNodeType(read);
    check(label, type?.primitive ? type.type : type?.constructor, 'Array');
  });
}
for (const [name, source, expected] of [
  [
    'parameter annotation ignores body var',
    'declare const convert: (x: number) => number[]; function read(value: ReturnType<typeof convert> = [1]) { var convert = (x: string) => x; const result = value; }',
    'Array',
  ],
  [
    'parameter annotation ignores body const',
    'declare const convert: (x: number) => number[]; function read(value: ReturnType<typeof convert> = [1]) { const convert = (x: string) => x; const result = value; }',
    'Array',
  ],
  [
    'parameter annotation ignores body class',
    'declare const C: number[]; function read(value: typeof C = [1]) { class C { x = "a"; } const result = value; }',
    'Array',
  ],
  [
    'parameter annotation ignores body enum',
    'declare const E: { A: number[] }; function read(value: (typeof E)["A"] = [1]) { enum E { A = "a" } const result = value; }',
    'Array',
  ],
  [
    'parameter annotation ignores body type alias',
    'type T = number[]; function read(value: T = [1]) { type T = string; const result = value; }',
    'Array',
  ],
  [
    'parameter annotation keeps own type parameter',
    'type T = number[]; function read<T extends string>(value: T) { const result = value; }',
    'string',
  ],
  [
    'parameter annotation sees sibling parameter',
    'declare const a: number[]; function read(a: string = "x", b: typeof a = "y") { const result = b; }',
    'string',
  ],
  [
    'parameter property sees sibling parameter',
    'declare const a: number[]; class Box { constructor(public a: string = "x", public b: typeof a = "y") { const result = b; } }',
    'string',
  ],
  [
    'guarded parameter union ignores body shadows',
    'declare function convert(x: number): number[]; function read(value: ReturnType<typeof convert> | boolean) {'
      + ' function convert(x: string) { return x; } if (typeof value !== "boolean") { const result = value; } }',
    'Array',
  ],
  [
    'destructured parameter alias ignores body type alias',
    'type Container = { box: { read(): number[] } }; function read({ box }: Container) {'
      + ' type Container = { box: { read(): string } }; const result = box.read(); }',
    'Array',
  ],
  [
    'callable parameter typeof ignores body function',
    'function convert() { return [1]; } function read(fn: typeof convert) {'
      + ' function convert() { return "x"; } const result = fn(); }',
    'Array',
  ],
  [
    'callable parameter typeof ignores body const',
    'const convert = () => [1]; function read(fn: typeof convert) {'
      + ' const convert = () => "x"; const result = fn(); }',
    'Array',
  ],
  [
    'callable parameter return type ignores body function',
    'function convert() { return [1]; } function read(fn: () => ReturnType<typeof convert>) {'
      + ' function convert() { return "x"; } const result = fn(); }',
    'Array',
  ],
  [
    'parameter member chain ignores body type alias',
    'type Outer = { inner: { leaf: number[] } }; function read(b: Outer) {'
      + ' type Outer = { inner: { leaf: string } }; const result = b.inner.leaf; }',
    'Array',
  ],
  [
    'parameter call member chain ignores body type alias',
    'type Fn = () => { leaf: number[] }; function read(fn: Fn) {'
      + ' type Fn = () => { leaf: string }; const result = fn().leaf; }',
    'Array',
  ],
  [
    'parameter index signature ignores body type alias',
    'type Dict = { [k: string]: number[] }; function read(d: Dict, k: string) {'
      + ' type Dict = { [k: string]: string }; const result = d[k]; }',
    'Array',
  ],
  [
    'parameter index signature chain ignores body type alias',
    'type Dict = { [k: string]: { leaf: number[] } }; function read(d: Dict, k: string) {'
      + ' type Dict = { [k: string]: { leaf: string } }; const result = d[k].leaf; }',
    'Array',
  ],
  [
    'parameter for-of element ignores body type alias',
    'type List = number[][]; function read(xs: List) {'
      + ' type List = string[]; for (const x of xs) { const result = x; } }',
    'Array',
  ],
  [
    'parameter for-of array destructuring ignores body type alias',
    'type List = [number[]][]; function read(xs: List) {'
      + ' type List = [string][]; for (const [x] of xs) { const result = x; } }',
    'Array',
  ],
  [
    'parameter for-of object destructuring ignores body type alias',
    'type List = { items: number[] }[]; function read(xs: List) {'
      + ' type List = { items: string }[]; for (const { items } of xs) { const result = items; } }',
    'Array',
  ],
  [
    'parameter array destructuring init ignores body type alias',
    'type Pair = [number[]]; function read(xs: Pair) {'
      + ' type Pair = [string]; const [first] = xs; const result = first; }',
    'Array',
  ],
  [
    'parameter nested object destructuring init ignores body type alias',
    'type Box = { a: { items: number[] } }; function read(b: Box) {'
      + ' type Box = { a: { items: string } }; const { a: { items } } = b; const result = items; }',
    'Array',
  ],
  [
    'parameter callback argument ignores body type alias',
    'type List = { each(cb: (x: number[]) => void): void }; function read(list: List) {'
      + ' type List = { each(cb: (x: string) => void): void }; list.each(x => { const result = x; }); }',
    'Array',
  ],
  [
    'parameter await thenable ignores body type alias',
    'type P = { then(cb: (v: number[]) => void): void }; async function read(p: P) {'
      + ' type P = { then(cb: (v: string) => void): void }; const result = await p; }',
    'Array',
  ],
  [
    'parameter await interface thenable ignores body interface',
    'interface Box { then(cb: (v: number[]) => void): void } async function read(p: Box) {'
      + ' interface Box { then(cb: (v: string) => void): void } const result = await p; }',
    'Array',
  ],
  [
    'parameter await member chain ignores body type alias',
    'type P = Promise<{ leaf: number[] }>; async function read(p: P) {'
      + ' type P = Promise<{ leaf: string }>; const result = (await p).leaf; }',
    'Array',
  ],
  [
    'parameter optional call ignores body nullable alias',
    'type Fn = () => number[]; function read(fn: Fn) {'
      + ' type Fn = (() => number[]) | undefined; const result = fn?.() || "x"; }',
    'Array',
  ],
  [
    'parameter generator yield-star ignores body type alias',
    'type Gen = Generator<number[], number[]>; function* read(g: Gen) {'
      + ' type Gen = Generator<string, string>; const result = yield* g; }',
    'Array',
  ],
  [
    'parameter keyof generic arg ignores body type alias',
    'type Box = { [k: string]: number[] }; function pick<T>(o: T): T[keyof T] { return (o as Record<string, any>).a; }'
      + ' function read(b: Box) { type Box = { [k: string]: string }; const result = pick(b); }',
    'Array',
  ],
  [
    'parameter literal inference ignores body type alias',
    'type Tag = "arr"; function make<T extends "arr" | "str">(tag: T): T extends "arr" ? number[] : string { return [] as any; }'
      + ' function read(t: Tag) { type Tag = "str"; const result = make(t); }',
    'Array',
  ],
  [
    'parameter annotation ignores body overload heads',
    'declare function convert(input: number): number[]; function read(value: ReturnType<typeof convert>) {'
      + ' function convert(input: string): string; function convert(input: string) { return input; } const result = value; }',
    'Array',
  ],
  [
    'sibling parameter still shadows outer ambient overload',
    'declare function convert(input: number): number[];'
      + ' function read(convert: () => string, value: ReturnType<typeof convert>) { const result = value; }',
    'string',
  ],
  [
    'generic parameter call explicit typeof arg keeps body scope',
    'const arg = "a"; function read(fn: <U>(x: U) => U) { const arg = [1]; const result = fn<typeof arg>(arg); }',
    'Array',
  ],
  [
    'generic parameter call parenthesized typeof arg keeps body scope',
    'const arg = "a"; function read(fn: <U>(x: U) => U) { const arg = [1]; const result = fn<(typeof arg)>(arg); }',
    'Array',
  ],
  [
    'generic parameter call qualified typeof arg keeps body scope',
    'const obj = { arg: "a" }; function read(fn: <U>(x: U) => U) {'
      + ' const obj = { arg: [1] }; const result = fn<typeof obj.arg>(obj.arg); }',
    'Array',
  ],
  [
    'generic parameter call promise return keeps body typeof arg',
    'const arg = "a"; async function read(fn: <U>(x: U) => Promise<U>) {'
      + ' const arg = [1]; const result = await fn<typeof arg>(arg); }',
    'Array',
  ],
  [
    'generic parameter call union typeof arg keeps body scope',
    'const arg = "a"; function read(fn: <U>(x: U) => U) {'
      + ' const arg = [1]; const result = fn<typeof arg | undefined>(arg); }',
    'Array',
  ],
  [
    'generic parameter call union alias arg keeps body scope',
    'type Local = string; function read(fn: <U>(x: U) => U) {'
      + ' type Local = number[]; const result = fn<Local | undefined>([1]); }',
    'Array',
  ],
  [
    'generic parameter call union return keeps body alias arg',
    'type Local = string; function read(fn: <U>(x: U) => U | undefined) {'
      + ' type Local = number[]; const result = fn<Local>([1]); }',
    'Array',
  ],
  [
    'generic parameter call union return keeps body typeof arg',
    'const arg = "a"; function read(fn: <U>(x: U) => U | undefined) {'
      + ' const arg = [1]; const result = fn<typeof arg>(arg); }',
    'Array',
  ],
  [
    'generic parameter call mixed union keeps outer and body scopes',
    'const convert = () => [1]; const arg = "a"; function read(fn: <U>(x: U) => ReturnType<typeof convert> | U) {'
      + ' const convert = () => "x"; const arg = [2]; const result = fn<typeof arg>(arg); }',
    'Array',
  ],
  [
    'generic parameter call array return element keeps body typeof arg',
    'const arg = "a"; function read(fn: <U>(x: U) => U[]) { const arg = [1]; const result = fn<typeof arg>(arg)[0]; }',
    'Array',
  ],
  [
    'generic parameter call tuple return element keeps body alias arg',
    'type Local = string; function read(fn: <U>(x: U) => [U]) {'
      + ' type Local = number[]; const result = fn<Local>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call array return union alias arg keeps body scope',
    'type Local = string; function read(fn: <U>(x: U) => U[]) {'
      + ' type Local = number[]; const result = fn<Local | undefined>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call nullable array return keeps body alias arg',
    'type Local = string; function read(fn: <U>(x: U) => (U | undefined)[]) {'
      + ' type Local = number[]; const result = fn<Local>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call Array return keeps body alias arg',
    'type Local = string; function read(fn: <U>(x: U) => Array<U>) {'
      + ' type Local = number[]; const result = fn<Local>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call Promise return keeps body alias arg',
    'type Local = string; async function read(fn: <U>(x: U) => Promise<U>) {'
      + ' type Local = number[]; const result = await fn<Local>([1]); }',
    'Array',
  ],
  [
    'generic parameter call Exclude union alias keeps body scope',
    'type LocalUnion = string | boolean; function read(fn: <U>(x: U) => U[]) {'
      + ' type LocalUnion = number[] | string; const result = fn<Exclude<LocalUnion, string>>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call Awaited union alias keeps body scope',
    'type LocalPromise = Promise<string> | Promise<string>; function read(fn: <U>(x: U) => U[]) {'
      + ' type LocalPromise = Promise<number[]> | Promise<number[]>; const result = fn<Awaited<LocalPromise>>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call indexed access alias keeps body scope',
    'type LocalBox = { a: string }; function read(fn: <U>(x: U) => U[]) {'
      + ' type LocalBox = { a: number[] }; const result = fn<LocalBox["a"]>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call Parameters union alias keeps body scope',
    'type LocalFn = ((a: string) => void) | ((a: string) => void); function read(fn: <U>(x: U) => U[]) {'
      + ' type LocalFn = ((a: number[]) => void) | ((a: number[]) => void); const result = fn<Parameters<LocalFn>[0]>([1])[0]; }',
    'Array',
  ],
  [
    'generic parameter call chained indexed access alias keeps body scope',
    'type Box = { inner: { a: string } }; function read(fn: <U>(x: U) => U) {'
      + ' type Box = { inner: { a: number[] } }; const result = fn<Box["inner"]["a"]>([1]); }',
    'Array',
  ],
  [
    'generic parameter call chained indexed access interface keeps body scope',
    'interface Box { inner: { a: string } } function read(fn: <U>(x: U) => U) {'
      + ' interface Box { inner: { a: number[] } } const result = fn<Box["inner"]["a"]>([1]); }',
    'Array',
  ],
  [
    'generic parameter call signature chained indexed access keeps body scope',
    'type Box = { inner: { a: string } }; function read(fn: <U extends { inner: { a: unknown } }>(x: U) => U["inner"]["a"]) {'
      + ' type Box = { inner: { a: number[] } }; const result = fn<Box>({ inner: { a: [1] } }); }',
    'Array',
  ],
  [
    'generic parameter call typeof chained indexed access keeps body scope',
    'const box = { inner: { a: "x" } }; function read(fn: <U>(x: U) => U) {'
      + ' const box = { inner: { a: [1] } }; const result = fn<(typeof box)["inner"]["a"]>([1]); }',
    'Array',
  ],
  [
    'generic parameter call ReturnType over typeof keeps body scope',
    'function make() { return "x"; } function read(fn: <U extends (...args: any[]) => any>(x: U) => ReturnType<U>) {'
      + ' function make() { return [1]; } const result = fn<typeof make>(make); }',
    'Array',
  ],
  [
    'generic parameter call ReturnType over alias keeps body scope',
    'type Make = () => string; function read(fn: <U extends (...args: any[]) => any>(x: U) => ReturnType<U>) {'
      + ' type Make = () => number[]; const result = fn<Make>(() => [1]); }',
    'Array',
  ],
  [
    'generic parameter call Awaited over typeof keeps body scope',
    'const p = Promise.resolve("x"); function read(fn: <U>(x: U) => Awaited<U>) {'
      + ' const p = Promise.resolve([1]); const result = fn<typeof p>(p); }',
    'Array',
  ],
  [
    'generic parameter call Awaited over alias keeps body scope',
    'type P = Promise<string>; function read(fn: <U>(x: U) => Awaited<U>) {'
      + ' type P = Promise<number[]>; const result = fn<P>(Promise.resolve([1])); }',
    'Array',
  ],
  [
    'generic parameter call InstanceType over typeof keeps body scope',
    'class C extends String {} function read(fn: <U extends abstract new (...args: any[]) => any>(x: U) => InstanceType<U>) {'
      + ' class C extends Array<number> {} const result = fn<typeof C>(C); }',
    'Array',
  ],
  [
    'generic parameter call Parameters over typeof keeps body scope',
    'function g(x: string) {} function read(fn: <U extends (...args: any[]) => any>(x: U) => Parameters<U>[0]) {'
      + ' function g(x: number[]) {} const result = fn<typeof g>(g); }',
    'Array',
  ],
  [
    'generic parameter call ThisParameterType over typeof keeps body scope',
    'function g(this: string) {} function read(fn: <U>(x: U) => ThisParameterType<U>) {'
      + ' function g(this: number[]) {} const result = fn<typeof g>(g); }',
    'Array',
  ],
  [
    'generic parameter call Exclude preserves both outer and body scopes',
    'type Bad = string; type L = string | boolean; function read(fn: <U>(x: U) => Exclude<U, Bad>) {'
      + ' type Bad = number[]; type L = number[] | string; const result = fn<L>([1]); }',
    'Array',
  ],
  [
    'generic parameter call element number index keeps body scope',
    'type List = string[]; function read(fn: <U extends readonly unknown[]>(x: U) => U[number]) {'
      + ' type List = number[][]; const result = fn<List>([[1]]); }',
    'Array',
  ],
  [
    'outer generic function chained indexed access keeps call scope',
    'type Box = { inner: { a: string } }; declare function fn<U>(x: U): U; function read() {'
      + ' type Box = { inner: { a: number[] } }; const result = fn<Box["inner"]["a"]>([1]); }',
    'Array',
  ],
  [
    'outer generic function ReturnType over typeof keeps call scope',
    'function make() { return "x"; } declare function fn<U extends (...args: any[]) => any>(x: U): ReturnType<U>; function read() {'
      + ' function make() { return [1]; } const result = fn<typeof make>(make); }',
    'Array',
  ],
  [
    'return annotation keeps body function scope',
    'declare function convert(x: number): number[]; function read(): ReturnType<typeof convert> { function convert(x: string) { return x; } return "x"; } const result = read();',
    'string',
  ],
]) {
  runBoth(name, `export {}; ${ source }`, (parser, program, label) => {
    const read = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result').get('init');
    const type = parser.makeResolver({ getScopeBinding: visibleBinding }).resolveNodeType(read);
    check(label, type?.primitive ? type.type : type?.constructor, expected);
  });
}
// A sibling can add an eager dependency after an earlier pass examined this Program.
runBoth('hoisted export observes the current dependencies', 'let key; export function read() { return key + 2; }', (parser, program, label) => {
  const declaration = parser.pickPath(program, 'VariableDeclarator');
  const read = parser.pickPath(program, 'BinaryExpression').get('left');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    collectBindingReferences: parser.makeResolver().collectBindingReferences,
  });
  const binding = adapter.getBinding({ scope: read.scope, name: 'key', path: read, read: read.node });
  function reaches() {
    return initializerReachesRead({
      adapter,
      binding,
      declaratorNode: declaration.node,
      usagePath: read,
      usageNode: read.node,
      requireInitialized: true,
    });
  }
  check(`${ label } before import`, reaches(), true);
  program.node.body.push(parser.parseAndScope('import "./cycle.mjs";').node.body[0]);
  check(`${ label } after import`, reaches(), false);
  program.node.body.pop();
  check(`${ label } after removal`, reaches(), true);
  program.node.body.unshift(parser.parseAndScope('require("./cycle.cjs");').node.body[0]);
  check(`${ label } after an early require`, reaches(), false);
  program.node.body.shift();
  check(`${ label } after removing the require`, reaches(), true);
});

// Unrelated dynamic lookup sites are indexed once instead of rescanned for every binding.
for (const [kind, statement] of [['eval', 'eval("");'], ['with', 'with (obj) {}']]) {
  const size = 64;
  const sites = Array.from({ length: size }, (unused, i) => `function site${ i }(obj) { ${ statement } }`);
  const source = `${ sites.join('\n') }\nfunction read() { let key; return key; }`;
  runBoth(`indexed ${ kind } sites`, source, (parser, program, label) => {
    const declaration = parser.pickPath(program, 'VariableDeclarator');
    const read = parser.pickPath(program, 'ReturnStatement').node.argument;
    const owner = program.node.body.at(-1);
    let visits = 0;
    for (const fn of program.node.body.slice(0, -1)) {
      const [first] = fn.body.body;
      const site = first.expression ?? first.body;
      const { start } = site;
      Object.defineProperty(site, 'start', {
        configurable: true,
        get() {
          visits++;
          return start;
        },
      });
    }
    function lookup() { return unwrittenLocalIsUndefined(declaration, owner, read); }
    check(`${ label }/outside all sites`, lookup(), true);
    visits = 0;
    for (let i = 0; i < size; i++) lookup();
    check(`${ label }/bounded site reads`, visits < size * 16, true);
  }, [], 'script');
}

finish();
