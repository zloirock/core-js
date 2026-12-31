import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// A cyclic self-reading container write settles without overflowing the stack
// while still injecting es.array.from for the reachable constructor on the slot.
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
  return ctor.from(items);
}