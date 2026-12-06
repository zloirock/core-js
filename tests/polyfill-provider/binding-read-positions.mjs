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
  ["value: ReturnType<typeof convert> = 'abc'", 'value'],
  ['...values: ReturnType<typeof convert>[]', 'values[0]'],
  ['value: ReturnType<typeof convert>', 'null! as typeof value'],
  ['box: { value: ReturnType<typeof convert> }', 'null! as typeof box.value'],
  ['box: { read(): ReturnType<typeof convert> }', 'null! as ReturnType<typeof box.read>'],
  ['[value]: ReturnType<typeof convert>[]', 'value'],
  ["[value]: ReturnType<typeof convert>[] = ['abc']", 'value'],
  ['{ value }: { value: ReturnType<typeof convert> }', 'value'],
  ["{ value }: { value: ReturnType<typeof convert> } = { value: 'abc' }", 'value'],
]) {
  runBoth(`annotation overload scope/${ parameter }`, `export {};
declare function convert(value: number): number[];
function read(${ parameter }) {
  function convert(input: string) { return input; }
  const result = ${ value };
}`, (parser, program, label) => {
    const read = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result').get('init');
    const type = parser.makeResolver({ getScopeBinding: visibleBinding }).resolveNodeType(read);
    check(label, type?.primitive ? type.type : type?.constructor, 'string');
  });
}
for (const [name, body] of [
  ['parameter-property', 'class Box { constructor(public value: ReturnType<typeof convert>) { function convert(x: string) { return x; } const result = value; } }'],
  ['parameter-property-default', `class Box { constructor(public value: ReturnType<typeof convert> = 'abc') {
  function convert(x: string) { return x; } const result = value;
} }`],
  ['method-default', 'class Box { read(value: ReturnType<typeof convert> = \'abc\') { function convert(x: string) { return x; } const result = value; } }'],
]) {
  runBoth(name, `export {}; declare function convert(x: number): number[]; ${ body }`, (parser, program, label) => {
    const read = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result').get('init');
    const type = parser.makeResolver({ getScopeBinding: visibleBinding }).resolveNodeType(read);
    check(label, type?.primitive ? type.type : type?.constructor, 'string');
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
