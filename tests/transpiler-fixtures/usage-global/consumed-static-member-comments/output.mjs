import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// Comment-separated member, folded key, and call-returned key each inject their own static
// (`es.array.from`, `es.array.of`, `es.array.from-async`).
export const result = Array /* receiver */. /* connector */from /* property */(/* argument */[1]);
export const folded = (() => /* inline receiver */Array)()['o' /* folded key */ + 'f'](1);
export const keyCall = Array[(() => /* key return */'fromAsync')()]([1]);