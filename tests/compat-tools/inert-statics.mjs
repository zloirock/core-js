// The registry's `inert` claim - a static runs no code of its arguments - checked against both
// implementations a target can end up with: the engine's own and core-js's. A trap at each of the first
// three slots counts every coercion, iteration, `toJSON`, `then` and accessor read the call performs. The
// core-js version counts as much as the native one: an error message built with `String(argument)` runs
// the argument's own conversion, and `Symbol.keyFor` is not `inert` for exactly that reason
import { deepEqual, ok } from 'node:assert/strict';
import { runInContext, staticRealm } from './core-js-realm.mjs';

const { staticMethods } = await fs.readJson('packages/core-js-compat/known-built-in-return-types.json');

const TRAP = `(function () {
  var ran = { count: 0 };
  function hit() { ran.count++; }
  var value = {
    valueOf: function () { hit(); return 1; },
    toString: function () { hit(); return 'key'; },
    toJSON: function () { hit(); return null; },
    then: function (resolve) { hit(); resolve(1); },
  };
  value[Symbol.toPrimitive] = function () { hit(); return 1; };
  value[Symbol.iterator] = function () { hit(); return [][Symbol.iterator](); };
  ['length', 'raw', 'next', 'value', 'get', 'set', 'enumerable', 'configurable', 'writable'].forEach(function (key) {
    Object.defineProperty(value, key, { enumerable: true, configurable: true, get: hit });
  });
  return { value: value, ran: ran };
})`;

function argumentCodeRuns(owner, method, mode) {
  const context = staticRealm(owner, method, mode);
  if (!context) return null;
  const trap = runInContext(TRAP, context);
  const call = runInContext(`(function (args) { try { ${ owner }.${ method }.apply(${ owner }, args); } catch (error) { /* a refusal runs nothing more */ } })`, context);
  return [0, 1, 2].map(slot => {
    // Optional callbacks must be absent, while Reflect methods need an object target.
    let count = 0;
    for (const args of [[undefined, undefined, undefined], [{}, {}, {}]]) {
      const { value, ran } = trap();
      args[slot] = value;
      call(args);
      count += ran.count;
    }
    return count;
  });
}

// the trap has to fire where a call does coerce, in both implementations, or every zero below reads as nothing
for (const mode of ['native', 'core-js']) {
  ok(argumentCodeRuns('Array', 'from', mode)[0], `control: Array.from (${ mode }) iterates the source without a mapper`);
  ok(argumentCodeRuns('Math', 'hypot', mode)?.every(Boolean), `control: Math.hypot (${ mode }) coerces each argument`);
  const runs = argumentCodeRuns('Reflect', 'defineProperty', mode);
  ok(runs[1], `control: Reflect.defineProperty (${ mode }) converts the key after checking the target`);
  ok(runs[2], `control: Reflect.defineProperty (${ mode }) reads the descriptor after converting the key`);
}

for (const [owner, methods] of Object.entries(staticMethods)) for (const [method, hint] of Object.entries(methods)) {
  if (!hint.inert) continue;
  let implementations = 0;
  for (const mode of ['native', 'core-js']) {
    const runs = argumentCodeRuns(owner, method, mode);
    if (runs === null) continue;
    implementations++;
    deepEqual(runs, [0, 0, 0], `${ owner }.${ method } (${ mode }) runs no code of its arguments`);
  }
  ok(implementations, `${ owner }.${ method }: at least one implementation is checked`);
}

echo(chalk.green('inert statics tested'));
