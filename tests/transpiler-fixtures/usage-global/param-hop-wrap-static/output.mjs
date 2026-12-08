import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.freeze";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.get-own-property-names";
import "core-js/modules/es.object.get-prototype-of";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.has-own";
import "core-js/modules/es.object.is";
import "core-js/modules/es.object.is-frozen";
import "core-js/modules/es.object.keys";
import "core-js/modules/es.object.seal";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// In usage-global, static leaves destructured under parameter patterns through object and array
// literal wrappers (IIFE arg, default, shifted, nested, multi-branch, multi-slot) inject their
// matching `Object.*` modules. Symbol iterator leaves load iterator modules.
const viaIifeHopWrap = (({
  w: [{
    hasOwn: h1
  }]
}) => h1)({
  w: [Object]
});
function viaDefaultHopWrap({
  w: [{
    is: i1
  }]
} = {
  w: [Object]
}) {
  return i1;
}
const viaShifted = (({
  w: [, {
    keys: k1
  }]
}) => k1)({
  w: [0, Object]
});
const viaDouble = (({
  w: [[{
    values: v1
  }]]
}) => v1)({
  w: [[Object]]
});
const viaHopBelow = (({
  w: [{
    x: {
      entries: e1
    }
  }]
}) => e1)({
  w: [{
    x: Object
  }]
});
const viaTwoBranches = (({
  a: {
    fromEntries: f1
  },
  b: {
    groupBy: g1
  }
}) => [f1, g1])({
  a: Object,
  b: Object
});
const viaTwoSlots = (({
  w: [{
    assign: a1
  }, {
    freeze: z1
  }]
}) => [a1, z1])({
  w: [Object, Object]
});
const viaTwoWraps = (({
  a: [{
    seal: s1
  }],
  b: [{
    isFrozen: r1
  }]
}) => [s1, r1])({
  a: [Object],
  b: [Object]
});
const viaSymbolWrap = (([{
  [Symbol.iterator]: it1
}]) => it1)([[1]]);
const viaSymbolHop = (({
  w: {
    [Symbol.iterator]: it2
  }
}) => it2)({
  w: [1]
});
function viaSymbolDefault([{
  [Symbol.iterator]: it3
}] = [[1]]) {
  return it3;
}
// A for-of head over a wrapped Object literal injects that static's global module too.
for (const {
  w: [{
    getOwnPropertyNames: g2
  }]
} of [{
  w: [Object]
}]) g2;
export { viaIifeHopWrap, viaDefaultHopWrap, viaShifted, viaDouble, viaHopBelow, viaTwoBranches, viaTwoSlots, viaTwoWraps, viaSymbolWrap, viaSymbolHop, viaSymbolDefault };

// Negatives: a branch holding a user value and an unpaired member receiver inject no Object static.
const viaUserSibling = (({
  a: {
    getPrototypeOf: p1
  },
  b: {
    getOwnPropertyDescriptors: c1
  }
}) => [p1, c1])({
  a: Object,
  b: userObj
});
const viaMemberReceiver = (({
  a: {
    isSealed: d1
  }
}) => d1)(globalThis.x);
export { viaUserSibling, viaMemberReceiver };