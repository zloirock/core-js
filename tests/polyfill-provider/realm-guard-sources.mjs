// Realm identity and possible absence are separate questions, in both parsers.
import {
  inlineCallProxyGlobalRoot,
  claimReceiverEvaluationMayThrow,
  proxyReceiverValueCanBeUndefined,
  realmSelectionCollapseOperand,
  undefinableOptionalGuard,
} from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import { planOptionalProbe, prepareGuardReceiver } from '../../packages/core-js-polyfill-provider/detect-usage/guard-preparation.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { cloneNode } from '../../packages/core-js-polyfill-provider/render.js';
import { createChecker } from './harness.mjs';

const { check, checkDeep, runBoth, finish } = createChecker('realm-guard-sources');
function context(parser, path) {
  return {
    path,
    scope: path.scope,
    adapter: (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' }),
  };
}
function resolvePure({ name }) {
  return ['globalThis', 'self', 'Iterator'].includes(name) ? { entry: name, hintName: name } : null;
}
for (const [yielded, realm] of [
  ['globalThis', true],
  ['globalThis.self', true],
  ['globalThis.window', true],
  ['globalThis.window?.self', true],
  ['globalThis.lib', false],
  ['globalThis.lib.self', false],
  ['globalThis.self.lib', false],
  ['globalThis["self"]', true],
  ['globalThis[key]', false],
  ['((globalThis))', true],
  ['(effect(), globalThis)', true],
  ['(effect(), globalThis.lib)', false],
]) runBoth(`call yield/${ yielded }`, `function get() { return ${ yielded }; } const result = get();`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const ctx = context(parser, path);
  const before = JSON.stringify(program.node);
  check(label, !!inlineCallProxyGlobalRoot({ callNode: path.node.init, ...ctx }), realm);
  check(`${ label }/speculation`, JSON.stringify(program.node), before);
});
for (const [value, pure, retained] of [
  ['choice ? globalThis : self', false, true],
  ['local ? globalThis : self', true, true],
  ['test() ? globalThis : self', false, true],
  ['test() ? (other() ? globalThis : self) : globalThis', false, true],
  ['test() ? globalThis : user', false, false],
  ['choice && globalThis', false, false],
]) runBoth(`selection policy/${ value }`, `const local = decide(); const result = ${ value };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const ctx = context(parser, path);
  const before = JSON.stringify(program.node);
  check(`${ label }/collapse`, !!realmSelectionCollapseOperand(path.node.init, ctx), pure);
  check(`${ label }/retained test`, !!realmSelectionCollapseOperand(path.node.init, ctx, { preserveTest: true }), retained);
  check(`${ label }/collapse after retained`, !!realmSelectionCollapseOperand(path.node.init, ctx), pure);
  check(`${ label }/speculation`, JSON.stringify(program.node), before);
});
for (const [source, throws] of [['(held = globalThis.window).self', true], ['globalThis.self', false]]) {
  runBoth(`read after probe/${ source }`, `let held; const result = ${ source };`, (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
    check(label, claimReceiverEvaluationMayThrow(path.node.init, resolvePure, context(parser, path)), throws);
  });
}
runBoth(
  'literal call result is not a realm',
  'function get() { return { slot: Array }; } const result = get()?.slot?.from;',
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
    const ctx = { ...context(parser, path), resolvePure };
    const plan = planOptionalProbe(unwrapRuntimeExpr(path.node.init), ctx, { hintName: 'Array$from' });
    check(`${ label }/source`, plan?.source?.type, 'CallExpression');
    check(`${ label }/callee`, plan?.source?.callee?.name, 'get');
  },
);
// A binding can retain the navigation itself; preparation still owns its call proof.
for (const [source, expected, capture] of [
  ['get()?.self', ['folded'], false],
  ['get().self?.self', ['guarded'], true],
  ['(get()?.self).self', ['folded'], false],
  ['null == get().self?.self ? void 0 : globalThis', ['deoptionalize'], true],
]) runBoth(`retained memo/${ source }`, `function get() { return globalThis; } const result = ${ source };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const ctx = { ...context(parser, path), resolvePure, injectorState: {
    isOwnPassPureBinding: name => name === '_self',
    getPureImport: name => name === '_self' ? { entry: 'self' } : null,
  } };
  const node = unwrapRuntimeExpr(path.node.init);
  const before = JSON.stringify(node);
  const events = [];
  const result = prepareGuardReceiver(node, ctx, {
    renderNav: () => node,
    cloneMemo: cloneNode,
    pure: pure => ({ type: 'Identifier', name: `_${ pure.hintName }` }),
    folded(pure) {
      events.push('folded');
      return { type: 'Identifier', name: `_${ pure.hintName }` };
    },
    guarded(probe) {
      events.push('guarded');
      return cloneNode(probe);
    },
    deoptionalize(probe) {
      events.push('deoptionalize');
      probe.optional = false;
    },
  });
  checkDeep(`${ label }/binding calls`, events, expected);
  check(`${ label }/capture`, result.capture, capture);
  check(`${ label }/source unchanged`, JSON.stringify(node), before);
});
for (const [setup, receiver] of [
  ['', '(choice ? globalThis : self)'],
  ['const g = globalThis;', '(choice ? g : globalThis)'],
  ['const g = globalThis; const selected = choice ? g : globalThis;', 'selected'],
  ['let held; const g = globalThis;', '(held = choice ? g : globalThis)'],
]) runBoth(`selected probe/${ receiver }`, `${ setup } const result = ${ receiver }.window;`, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  check(label, proxyReceiverValueCanBeUndefined(path.node.init, resolvePure, context(parser, path)), true);
});
function describeGuardSource(node) {
  const inner = unwrapRuntimeExpr(node);
  if (!inner) return null;
  if (inner.type === 'MemberExpression' || inner.type === 'OptionalMemberExpression') return `member:${ inner.property?.name }`;
  if (inner.type === 'CallExpression' || inner.type === 'OptionalCallExpression') return `call:${ inner.callee?.name }`;
  return inner.type;
}
for (const [setup, receiver, expectedSource] of [
  ['function get() { return globalThis.window; }', 'get()?.Array?.from', 'call:get'],
  ['function get() { return globalThis; }', 'get().window?.Array?.from', 'member:window'],
  ['', 'globalThis.window?.self?.Iterator.from', 'member:window'],
  ['', '(globalThis.window?.self)?.Iterator?.from', 'member:window'],
  ['', 'globalThis.window?.global?.Iterator.from', 'member:global'],
  ['declare const flag: boolean;', '(flag ? (void 0) : globalThis)?.Iterator.from', 'ConditionalExpression'],
  ['declare const flag: boolean;', '(flag ? (void 0 as any) : globalThis)?.Iterator.from', 'ConditionalExpression'],
  ['declare const flag: boolean;', '(flag ? undefined! : globalThis)?.Iterator.from', 'ConditionalExpression'],
  ['declare const flag: boolean;', '(flag ? (void 0 satisfies undefined) : globalThis)?.Iterator.from', 'ConditionalExpression'],
  ['declare const flag: boolean;', '(flag ? globalThis : (void 0))?.Iterator.from', 'ConditionalExpression'],
]) for (const native of [false, true]) runBoth(
  `guard/${ receiver }/${ native }`,
  `${ setup } const result = ${ receiver };`,
  (parser, program, label) => {
    const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
    const ctx = context(parser, path);
    const resolve = native ? ({ name }) => name === 'Iterator' ? resolvePure({ name }) : null : resolvePure;
    const before = JSON.stringify(program.node);
    const result = undefinableOptionalGuard(unwrapRuntimeExpr(path.node.init), resolve, ctx);
    check(`${ label }/kind`, result.kind, 'guard');
    check(`${ label }/source`, describeGuardSource(result.object), expectedSource);
    checkDeep(`${ label }/repeat`, undefinableOptionalGuard(unwrapRuntimeExpr(path.node.init), resolve, ctx), result);
    check(`${ label }/speculation`, JSON.stringify(program.node), before);
  },
);
for (const [name, source, expected, bounded = false] of [
  ['shadowed param wrapped', 'function f(flag: boolean, undefined: any) { const result = flag ? (undefined as any) : globalThis; }', false],
  ['shadowed param bare', 'function f(flag: boolean, undefined: any) { const result = flag ? undefined : globalThis; }', false],
  ['unshadowed wrapped', 'function f(flag: boolean) { const result = flag ? (undefined as any) : globalThis; }', true],
  ['ambient module declare const undefined', 'declare const undefined: undefined; export function f(flag: boolean) { const result = flag ? undefined : globalThis; }', true],
  ['runtime namespace undefined', 'namespace undefined { export const x = 1; } export function f(flag: boolean) { const result = flag ? (undefined as any) : globalThis; }', false],
  ['shadowed undefined holding window', 'export function f(flag: boolean) { const undefined = globalThis.window; const result = flag ? undefined : globalThis; }', true],
  ['alias env holding window', 'export function f(flag: boolean) { const env = globalThis.window; const result = flag ? env : globalThis; }', true],
  ['direct window branch', 'export function f(flag: boolean) { const result = flag ? globalThis.window : globalThis; }', true],
  ['self-referential conditional terminates', 'export function f(flag: boolean) { var result: any = flag ? result : globalThis; }', false],
  [
    'shared conditional DAG defined',
    'export function f(flag: boolean) { const g0 = globalThis; const g1 = flag ? g0 : g0; '
      + 'const g2 = flag ? g1 : g0; const g3 = flag ? g2 : g1; const g4 = flag ? g3 : g2; const g5 = flag ? g4 : g3; '
      + 'const g6 = flag ? g5 : g4; const g7 = flag ? g6 : g5; const g8 = flag ? g7 : g6; const result = flag ? g8 : g7; }',
    false,
    true,
  ],
  [
    'sequence-prefixed shared conditional DAG defined',
    'export function f(flag: boolean) { let n = 0; const g0 = globalThis; const g1 = (++n, flag ? g0 : g0); '
      + 'const g2 = (++n, flag ? g1 : g0); const g3 = (++n, flag ? g2 : g1); const g4 = (++n, flag ? g3 : g2); '
      + 'const g5 = (++n, flag ? g4 : g3); const g6 = (++n, flag ? g5 : g4); const result = (++n, flag ? g6 : g5); }',
    false,
    true,
  ],
  [
    'shared conditional DAG window',
    'export function f(flag: boolean) { const g0 = globalThis.window; const g1 = flag ? g0 : globalThis; '
      + 'const g2 = flag ? g1 : g0; const g3 = flag ? g2 : g1; const result = flag ? g3 : g2; }',
    true,
  ],
  [
    'mutual conditional cycle window',
    'export function f(flag: boolean) { var a: any = flag ? b : globalThis.window; '
      + 'var b: any = flag ? a : globalThis; const result = b; }',
    true,
  ],
]) runBoth(`undefinable conditional/${ name }`, source, (parser, program, label) => {
  const path = parser.pickPath(program, 'VariableDeclarator', item => item.node.id.name === 'result');
  const ctx = context(parser, path);
  let conditionals = 0;
  let consequentReads = 0;
  let bindingLookups = 0;
  if (bounded) {
    for (const { node } of parser.collectPaths(program, 'ConditionalExpression')) {
      conditionals++;
      const { consequent } = node;
      Object.defineProperty(node, 'consequent', {
        configurable: true,
        enumerable: true,
        get() {
          consequentReads++;
          return consequent;
        },
      });
    }
    const { getBinding } = ctx.adapter;
    ctx.adapter.getBinding = function (...args) {
      bindingLookups++;
      return getBinding.apply(this, args);
    };
  }
  check(label, proxyReceiverValueCanBeUndefined(path.node.init, resolvePure, ctx), expected);
  if (bounded) {
    check(`${ label }/counter armed`, consequentReads > conditionals && bindingLookups > conditionals, true);
    check(`${ label }/bounded DAG consequent reads (${ consequentReads })`, consequentReads <= 2 * conditionals ** 2, true);
    check(`${ label }/bounded DAG binding lookups (${ bindingLookups })`, bindingLookups <= 6 * conditionals ** 2, true);
  }
});
finish();
