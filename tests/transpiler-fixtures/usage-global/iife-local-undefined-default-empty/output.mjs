import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// An uninitialized local `var undefined` is provably undefined, so the IIFE default runs.
export function empty() {
  {
    var undefined;
  }
  return (({
    from
  } = Array) => from([4]))(undefined);
}