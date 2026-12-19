import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
// Reassigning the destructured method through a cast breaks its link to
// Array.from. The replacement returns a string, so an array-only at would fail.
export function first() {
  const replacement: any = () => 'abc';
  let {
    from
  } = Array;
  (from as any) = replacement;
  return from('x').at(0);
}