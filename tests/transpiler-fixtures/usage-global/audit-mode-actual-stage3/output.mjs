import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.at";
import "core-js/modules/esnext.promise.all-keyed";
// `mode: 'actual'` includes Stage 3 proposals on top of `stable`: `Promise.allKeyed` emits
// `esnext.promise.all-keyed` in `actual` mode, whereas `mode: 'stable'` skips it.
const keyed = Promise.allKeyed({
  a: 1
});
const last = [1, 2, 3].at(-1);
console.log(keyed, last);