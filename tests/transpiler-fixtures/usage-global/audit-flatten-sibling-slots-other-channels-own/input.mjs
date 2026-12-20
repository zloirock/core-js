// Sibling-slot proxy substitution skips slots owned wholesale by another channel (`in`, destructure
// init/right, and IIFE param-pattern args in call, optional call, and `new`). Each channel uses a
// distinct constructor family so losing any one channel drops its modules.
const { Array: { of } } = globalThis, hasMap = 'Map' in globalThis;
const { Object: { entries } } = globalThis, fnArg = (function ({ Promise }) { return Promise; })(globalThis);
const { Object: { assign } } = globalThis, arrowArg = (({ WeakMap }) => WeakMap)(globalThis);
const { Object: { hasOwn } } = globalThis, secondArg = (function (a, { Set }) { return Set; })(1, globalThis);
const { Object: { keys } } = globalThis, optionalArg = (function ({ WeakSet }) { return WeakSet; })?.(globalThis);
const { Object: { freeze } } = globalThis, constructedArg = new (function ({ URL }) { this.u = URL; })(globalThis);
const { Number: { isInteger } } = globalThis, nested = () => { const NAME = 'DOMException'; return globalThis[NAME]; };

// Negatives: plain sibling read, static off known ctor, and non-pattern IIFE param keep substitution.
const { Array: { from } } = globalThis, plain = globalThis;
const { Object: { values } } = globalThis, staticOff = globalThis.Object.fromEntries([]);
const { Number: { isFinite } } = globalThis, plainArg = (function (g) { return g; })(globalThis);

export { of, hasMap, entries, fnArg, assign, arrowArg, hasOwn, secondArg, isInteger, nested };
export { keys, optionalArg, freeze, constructedArg };
export { from, plain, values, staticOff, isFinite, plainArg };
