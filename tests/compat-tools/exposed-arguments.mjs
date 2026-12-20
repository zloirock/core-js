// The registry's hand-out claims checked against behaviour. A static listed without `exposesArgument` at a
// slot is taken to hand the value there to nothing but itself, and the escape analysis narrows on that
// claim. Each static is called with a holder at slots 0-2 and fillers elsewhere - a fresh object, a
// recording callback, an iterable, a key, the holder's own method key - and a holder that becomes
// reachable from another argument, through the callback or through a result its type does not show must
// be a hand-out the model accounts for. Both the engine's implementations and core-js's are checked
import { deepEqual, ok } from 'node:assert/strict';
import { runInContext, staticRealm } from './core-js-realm.mjs';
import { directivesOf } from '../../packages/core-js-polyfill-provider/resolve-node-type/base.js';

const { staticMethods } = await fs.readJson('packages/core-js-compat/known-built-in-return-types.json');

// A container result carries what it holds. A call running its argument-0 callback passes it the other arguments.
const HOLDING_RESULTS = new Set(['Array', 'AsyncIterator', 'Iterator', 'Map', 'Promise', 'Set', 'WeakMap', 'WeakSet']);
const PRIMITIVE_TYPES = new Set(['bigint', 'boolean', 'null', 'number', 'string', 'symbol', 'undefined']);
// Among callbacks reached indirectly, only the JSON replacer sees the holder itself as `this`.
// A map or groupBy callback receives its elements, and a rejection reason rides in the result.
const IMPLICIT_CALLBACK_SLOTS = { 'JSON.stringify': [0] };
// flagged hand-outs the probe cannot run: they need the holder to be iterable, and a holder made iterable
// runs its own iterator body on the spread, which the analysis already counts
const NEEDS_ITERABLE_HOLDER = new Set(['Object.fromEntries[0]', 'Object.groupBy[0]']);

// does the result hold what the call was handed - a container whose element is not pinned to primitives?
function resultHoldsArgument(hint) {
  if (!HOLDING_RESULTS.has(hint?.type)) return false;
  const inner = hint.element ?? hint.resolved ?? null;
  return inner === null || (Array.isArray(inner) ? inner : [inner]).some(member => !PRIMITIVE_TYPES.has(member?.type ?? member));
}

// The probe sees a copied method just like a stored holder. Only Object.assign copies
// source members onto its target, so other writes must still account for each slot.
function modelled(name, hint, slot) {
  return hint.exposesArgument?.includes(slot) || hint.mutatesArgument?.includes(slot)
    || (name === 'Object.assign' && slot > 0 && hint.mutatesArgument?.includes(0))
    || (slot > 0 && directivesOf(hint).includes('argument-return')) || IMPLICIT_CALLBACK_SLOTS[name]?.includes(slot);
}

ok(!modelled('Reflect.set', { mutatesArgument: [0, 3] }, 2), 'writing the target or receiver does not account for the value');

// is the holder, or its method, reachable from this value - itself, its prototype, a property value or an
// accessor of it, two levels deep?
function reaches(value, holder, depth = 0) {
  if (value === holder || value === holder.m) return true;
  if (depth > 2 || value === null || (typeof value != 'object' && typeof value != 'function')) return false;
  if (Object.getPrototypeOf(value) === holder) return true;
  return Reflect.ownKeys(value).some(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor.get === holder.m || descriptor.set === holder.m
      || ('value' in descriptor && reaches(descriptor.value, holder, depth + 1));
  });
}

const PROBE = `(function (owner, method, slot, first, second) {
  var seen = [];
  var holder = { v: 1, m: function () { return this.v; } };
  var fillers = [
    function () { return {}; },
    function () { return function recorder() { seen.push(this); seen.push.apply(seen, arguments); return 1; }; },
    function () { return [1]; },
    function () { return 'k'; },
    function () { return 'm'; },
    function () { return { get k() { seen.push(this); return this; } }; },
  ];
  var picks = [first, second];
  var args = [];
  for (var i = 0, p = 0; i < 3; i++) args.push(i === slot ? holder : fillers[picks[p++]]());
  var result;
  // a hand-out made before the call throws is still made: the callback ran with the holder
  try { result = globalThis[owner][method].apply(globalThis[owner], args); } catch (error) { /* observed below */ }
  return { holder: holder, args: args, seen: seen, result: result };
})`;

// the slots at which one static was seen handing the holder on - the holder at each of the first three,
// every pair of fillers beside it
async function staticHandOuts({ probe, RealmPromise, owner, method, hint }) {
  const slots = new Set();
  for (let slot = 0; slot < 3; slot++) for (let first = 0; first < 6; first++) for (let second = 0; second < 6; second++) {
    const { args, holder, result, seen } = probe(owner, method, slot, first, second);
    if (result instanceof RealmPromise) {
      // an async static runs its callback later, and a rejection left unhandled would surface in the realm
      try {
        await result;
      } catch {
        // settled either way
      }
      await sleep(0);
    }
    if (args.some((arg, index) => index !== slot && reaches(arg, holder)) || seen.some(value => reaches(value, holder))
      || (result !== holder && !resultHoldsArgument(hint) && reaches(result, holder))) slots.add(slot);
  }
  return slots;
}

for (const mode of ['native', 'core-js']) {
  const unmodelled = [];
  const missing = [];
  for (const [owner, methods] of Object.entries(staticMethods)) for (const [method, hint] of Object.entries(methods)) {
    // A callability-only entry makes no claim about which arguments may escape.
    if (!Object.keys(hint).length) continue;
    const realm = staticRealm(owner, method, mode);
    if (!realm) continue;
    const probe = runInContext(PROBE, realm);
    const RealmPromise = runInContext('Promise', realm);
    const name = `${ owner }.${ method }`;
    const observed = await staticHandOuts({ probe, RealmPromise, owner, method, hint });
    for (const slot of observed) if (!modelled(name, hint, slot)) unmodelled.push(`${ name }[${ slot }]`);
    // Check the reverse direction too: an empty observation must not pass for a flagged slot.
    for (const slot of [...hint.exposesArgument ?? [], ...IMPLICIT_CALLBACK_SLOTS[name] ?? []]) {
      const slotName = `${ name }[${ slot }]`;
      if (!observed.has(slot) && !NEEDS_ITERABLE_HOLDER.has(slotName)) missing.push(slotName);
    }
  }
  deepEqual(unmodelled, [], `${ mode }: every hand-out the statics perform is one the model accounts for`);
  deepEqual(missing, [], `${ mode }: every flagged hand-out is observed`);
}

echo(chalk.green('exposed arguments tested'));
