import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.push";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.includes";
import "core-js/modules/web.self";
// Doubly side-effectful proxy chains resolve distinct instance methods per line
// without masking: Array#find, Array#at, and String#includes each narrow cleanly.
let log = [];
function eff(tag) {
  log.push(tag);
  return 0;
}
const callInstance = (eff('a'), globalThis)[eff('b'), 'self'].Array.prototype.find.call([1, 2], x => x > 1);
const {
  at
} = (eff('c'), globalThis)[eff('d'), 'self'].Array.prototype;
const doubleHop = (eff('e'), globalThis)[eff('f'), 'self'][eff('g'), 'window'].String.prototype.includes.call('abc', 'a');
export { callInstance, at, doubleHop, log };