import _Array$from from "@core-js/pure/actual/array/from";
// A cyclic self-reading container write settles without overflowing the stack
// while still guarding the reachable Array.from call on the destructured slot.
export function collect(steps, items) {
  const holder = {
    head: {
      value: null,
      next: {
        value: Array
      }
    }
  };
  while (steps-- > 0) holder.head = holder.head.next;
  const {
    head: {
      value: ctor
    }
  } = holder;
  return (ctor === Array ? _Array$from : ctor.from.bind(ctor))(items);
}