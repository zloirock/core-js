// Independent output invariant: a runtime reference to a backed proxy global must be
// substituted or belong to a reviewed exception. Local bindings and erased types do not count.
// Window/global have no pure entry and are intentionally outside this invariant.
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { transformFromAstSync } from '@babel/core';
import transformClassStaticBlock from '@babel/plugin-transform-class-static-block';
import transformTypeScript from '@babel/plugin-transform-typescript';
import traverseModule from '@babel/traverse';
import { createChecker } from '../polyfill-provider/harness.mjs';
import { collectFixtures } from './fixture-shards.mjs';

const traverse = traverseModule.default ?? traverseModule;
const { check, checkDeep, checkTruthy, finish } = createChecker('proxy-global-invariant');
const ROOT = new URL('../transpiler-fixtures/usage-pure/', import.meta.url);
// Counts are exact, including zero: an additional stranded reference cannot hide behind a
// file-wide waiver, and removing an exception requires removing its stale allowance too.
const ALLOWED = new Map([
  // Explicit opt-outs.
  ['audit-anchored-disable-file-negative', ['globalThis']],
  ['audit-disable-next-line-over-a-stored-nav', ['globalThis']],
  ['audit-proxy-hop-normalize-disabled-line', ['globalThis', 'globalThis', 'globalThis']],
  ['exported-installer-on-a-disabled-line', ['globalThis']],
  ['opt-out-over-a-guarded-navigation', ['globalThis', 'globalThis']],
  ['opt-out-receiver-optional', ['globalThis']],
  ['opt-out-receiver-realm', ['globalThis']],
  ['opt-out-receiver-realm-arm', ['globalThis']],
  ['opt-out-receiver-realm-loop', ['globalThis']],
  ['realm-guard-sources/disabled', ['globalThis']],
  ['realm-left-patched-native-owner-decides', ['globalThis']],
  ['realm-selection-disabled-assignment', ['globalThis', 'globalThis']],
  ['realm-selection-disabled-declaration', ['globalThis', 'globalThis']],
  ['realm-selection-disabled-typeof', ['self', 'self', 'globalThis']],
  ['user-selection-opted-out', ['globalThis', 'globalThis']],
  // Targets or exclude make this root unavailable; a different backed hop may still fold.
  ['assign-after-a-possible-shim-in-an-installer', ['globalThis', 'globalThis', 'globalThis']],
  ['audit-forced-include-modern-targets', Array(4).fill('globalThis')],
  ['audit-opaque-root-se-key-keeps-its-claim', Array(5).fill('globalThis')],
  ['audit-proxy-host-optional-erases-by-entry', Array(2).fill('globalThis')],
  ['audit-realm-fold-drops-its-guard', Array(3).fill('globalThis')],
  ['audit-realm-run-under-an-excluded-root-bare-root', ['globalThis']],
  ['audit-realm-run-under-an-excluded-root-guarded-over-store', ['globalThis']],
  ['claimless-native-realm-patterns', Array(5).fill('globalThis')],
  ['computed-constructor-in-a-patch-loop', ['globalThis', 'globalThis']],
  ['computed-global-constructor-as-an-installer-argument', ['globalThis', 'globalThis']],
  ['computed-static-before-rest-on-native-global-this', ['globalThis']],
  ['conditional-realm-alias-before-rest', ['self']],
  ['conditional-write-to-a-native-promise-constructor', ['globalThis']],
  ['declined-realm-excluded-root', ['globalThis']],
  ['excluded-realm-root-guard-stored-carriers', Array(4).fill('globalThis')],
  ['excluded-self-parameter-passthrough', ['self']],
  ['exported-installer-before-a-global-read', ['globalThis', 'globalThis']],
  ['exported-installer-with-a-destructured-parameter', ['globalThis', 'globalThis']],
  ['guarded-alias-realm-proxy-comparator-native-realm', ['globalThis', 'globalThis', 'globalThis', 'self', 'globalThis']],
  ['installer-with-a-fallback-for-assign', ['globalThis', 'globalThis']],
  ['iterator-receiver-probe-assign', ['globalThis']],
  ['iterator-receiver-probe-loop', ['globalThis']],
  ['iterator-receiver-probe-native', ['globalThis']],
  ['iterator-receiver-probe-optional', ['globalThis']],
  ['iterator-realm-default-beside-native-static', ['globalThis']],
  ['iterator-realm-effectful-key-beside-native-static', ['globalThis']],
  ['iterator-realm-leaf-beside-native-static', ['globalThis']],
  ['plain-static-before-rest-on-native-global-this', ['globalThis']],
  ['realm-alias-window-probe-native-root', ['globalThis', 'self']],
  ['realm-guard-sources/call-native-constructor', ['globalThis']],
  ['realm-guard-sources/native-self', ['globalThis']],
  ['realm-guard-sources/sealed-self', ['globalThis']],
  ['selected-realm-rest-native-helpers', ['globalThis']], // Chrome 130 supplies the selected realm.
  ['shared-static-installer', ['globalThis']], // Chrome 115 supplies globalThis for the first installer call.
  ['static-on-a-patched-promise-extracted-in-try', ['globalThis', 'globalThis']],
  ['unclaimed-realm-statics', ['globalThis']],
  ['user-selection-native-left', ['globalThis', 'globalThis']],
  // Slot writes deopt the original live binding, including compound writes and aliases - for the reads
  // after them: a read ahead of every write still takes the ponyfill.
  ['audit-mutated-globalthis-container', ['globalThis']],
  ['audit-mutated-hop-slot-reads', ['self']],
  ['audit-mutated-proxy-root-reads', ['self', 'self']],
  ['audit-mutated-self-copy-mutated-receiver', ['self']],
  ['audit-nested-proxy-destructure-binding-narrows-mut-from', ['self']],
  ['audit-nested-proxy-destructure-binding-narrows-mut-iter', ['self']],
  ['audit-nested-proxy-destructure-binding-narrows-via-alias', ['self']],
  ['audit-nested-proxy-destructure-binding-narrows-via-param', ['self']],
  ['declined-realm-mutated-hop', ['globalThis', 'globalThis']],
  ['logical-assignment-through-saved-realm', ['globalThis']], // A cyclic import can call replace before the realm is saved.
  ['realm-name-install-leaves-bare-globals-served', ['globalThis', 'globalThis', 'globalThis']],
  ['realm-root-replaced-keeps-the-generic-dispatch', ['self']],
  ['written-realm-deep-declaration', ['self']],
  ['written-realm-nested-assignment', ['self']],
  ['written-realm-nested-bodyless', ['self']],
  ['written-realm-nested-declaration', ['self']],
  ['written-realm-nested-default', ['self']],
  ['written-realm-nested-siblings', ['self']],
]);

function hasBackedCandidate(source) {
  return /\b(?:globalThis|self)\b|\\u/u.test(source);
}

function references(source) {
  let ast;
  let usedDialect;
  for (const dialect of [['typescript'], ['typescript', 'jsx'], ['flow', 'jsx']]) {
    try {
      ast = parse(source, {
        sourceType: 'unambiguous',
        allowReturnOutsideFunction: true,
        plugins: [...dialect, 'decorators-legacy', 'decoratorAutoAccessors'],
      });
      usedDialect = dialect;
      break;
    } catch { /* Try the other admitted fixture dialect. */ }
  }
  if (!ast) throw new Error('Output cannot be parsed by the invariant oracle');
  if (usedDialect[0] === 'typescript') {
    // Erase TS-only declarations (`declare`, interfaces) and lower TS runtime bindings
    // (`namespace`, `enum`, parameter properties) so Babel's scope tracker sees real JS bindings.
    // eslint-disable-next-line node/no-sync -- invariant oracle transforms one fixture output synchronously
    const { code } = transformFromAstSync(ast, source, {
      configFile: false,
      babelrc: false,
      plugins: [
        transformClassStaticBlock,
        [transformTypeScript, { allowDeclareFields: true, onlyRemoveTypeImports: true, isTSX: usedDialect.includes('jsx') }],
      ],
    });
    ast = parse(code, {
      sourceType: 'unambiguous',
      allowReturnOutsideFunction: true,
      plugins: [...usedDialect.includes('jsx') ? ['jsx'] : [], 'decorators-legacy', 'decoratorAutoAccessors'],
    });
  }
  const found = [];
  traverse(ast, {
    ReferencedIdentifier(p) {
      if ((p.node.name === 'globalThis' || p.node.name === 'self')
        && !p.scope.getBinding(p.node.name) && !p.findParent(parent => parent.isFlow() && !parent.isTypeCastExpression())) {
        found.push(p.node.name);
      }
    },
  });
  return found;
}

checkDeep('positive: every unbound runtime read is visible', references('consume(globalThis, self);'), ['globalThis', 'self']);
checkDeep('negative: locals, member names and strings', references('function f(globalThis, self) { return globalThis.self + self; } const x = "self";'), []);
checkDeep('negative: erased TS type query', references('type T = typeof globalThis;'), []);
checkDeep('positive: ambient declare const does not shadow runtime self', references('declare const self: any; export const value = self.Promise.withResolvers;'), ['self']);
checkDeep(
  'positive: ambient declare const does not shadow runtime globalThis',
  references('declare const globalThis: any; export const value = globalThis.Array.of(31);'),
  ['globalThis'],
);
checkDeep('negative: computed key inside interface is erased', references('interface I { [globalThis.Symbol.iterator](): Iterator<number> }'), []);
checkDeep('negative: computed key inside declare class is erased', references('declare class C { [globalThis.Symbol.iterator](): void }'), []);
checkDeep('positive: computed key inside runtime class stays live', references('class C { [globalThis.Symbol.iterator]() {} }'), ['globalThis']);
check('admission filter admits Unicode-escaped self', hasBackedCandidate(String.raw`consume(\u0073elf);`), true);
checkDeep('positive: Unicode-escaped self is visible', references(String.raw`consume(\u0073elf);`), ['self']);
checkDeep('negative: type-only import beside local const globalThis stays bound', references(
  'import type { default as globalThis } from "@core-js/pure/actual/global-this"; const globalThis = { Array: { from: () => 19 } }; export const result = globalThis.Array.from();',
), []);
checkDeep('Flow cast keeps its runtime operand', references('consume((globalThis: typeof self));'), ['globalThis']);
checkDeep('unbacked environment names', references('consume(window, global);'), []);

let checked = 0;
const seen = new Set();
for (const fixture of await collectFixtures(fileURLToPath(ROOT))) {
  const directory = path.relative(fileURLToPath(ROOT), fixture).replaceAll('\\', '/');
  for (const filename of ['output.mjs', 'output.babel-v7.mjs', 'output-unplugin.mjs']) {
    let source;
    try { source = await fs.readFile(path.join(fixture, filename), 'utf8'); } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') continue;
      throw error;
    }
    // Fast admission only: no backed spelling or Unicode escape in the bytes means no such identifier in the AST.
    if (!hasBackedCandidate(source)) continue;
    let actual;
    try { actual = references(source); } catch (error) {
      check(`${ directory }/${ filename }/parse`, error.message, 'parseable');
      continue;
    }
    checked++;
    seen.add(directory);
    checkDeep(`${ directory }/${ filename }`, actual, ALLOWED.get(directory) ?? []);
  }
}
checkTruthy('nonempty proxy-bearing corpus', checked > 500);
for (const directory of ALLOWED.keys()) check(`${ directory }/allowance exercised`, seen.has(directory), true);
finish();
