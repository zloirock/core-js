// Inline-call proof rejects callees that do not yield their return expression (`async`, generator,
// async generator, bare/missing return, `this`); distinct unmasked statics keep every row observable.
export const asyncArrow = (async () => Map)().groupBy([1], v => v);
export const generator = (function* () { return Array; })().fromAsync([1]);
export const generatorOf = (function* () { return Array; })().of(1);
export const asyncGenerator = (async function* () { return Object; })().entries({ a: 1 });
export const bareReturn = (() => { return; })().hypot(3, 4);
export const noReturn = (function () { })().parseFloat('1.5');
export const thisValue = (function () { return this; })().ownKeys({ b: 2 });
export const awaited = (async () => Promise)().then(p => p.resolve(1));
export const control = (() => String)().fromCodePoint(99);
