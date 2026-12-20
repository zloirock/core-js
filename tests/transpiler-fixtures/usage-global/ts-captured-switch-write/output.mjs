import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The case binding does not shadow the switch discriminant. Its write to
// the outer variable runs before the read even though it appears later.
// The array needs at alongside the initial string.
export function first(key: number) {
  let value = 'initial';
  replace();
  return value.at(0);
  function replace() {
    // @ts-expect-error The assignment deliberately changes the receiver family.
    switch (value = [10], key) {
      case 1:
        const value = 'inner';
        return value;
    }
  }
}