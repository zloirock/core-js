import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The unconditional write only sets other. When the flag is off,
// Object.assign leaves Array.from untouched and the read needs its module.
export function read(flag) {
  (function (target) {
    target.other = 1;
    Object.assign(flag ? target : {}, {
      from: () => 99
    });
  })(Array);
  return Array.from([7]);
}