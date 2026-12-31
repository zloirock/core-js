// A cyclic self-reading cursor walk beside a getter-bearing sibling read in a
// for-of head settles without overflowing the stack; usage-pure needs no rewrite.
const list = {
  head: null,
  tail: {
    value: null,
    get v() {
      return this.value;
    }
  }
};
export function step(visit) {
  while (list.head) list.head = list.head.next;
  for (const {
    id
  } of [list.tail.value]) visit(id);
}