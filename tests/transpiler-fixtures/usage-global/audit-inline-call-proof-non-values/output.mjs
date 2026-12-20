import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.async-iterator";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.reject";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Inline-call proof rejects callees that do not yield their return expression (`async`, generator,
// async generator, bare/missing return, `this`); distinct unmasked statics keep every row observable.
export const asyncArrow = (async () => Map)().groupBy([1], v => v);
export const generator = function* () {
  return Array;
}().fromAsync([1]);
export const generatorOf = function* () {
  return Array;
}().of(1);
export const asyncGenerator = async function* () {
  return Object;
}().entries({
  a: 1
});
export const bareReturn = (() => {
  return;
})().hypot(3, 4);
export const noReturn = function () {}().parseFloat('1.5');
export const thisValue = function () {
  return this;
}().ownKeys({
  b: 2
});
export const awaited = (async () => Promise)().then(p => p.resolve(1));
export const control = (() => String)().fromCodePoint(99);