// A loop head destructures a method off the elements of an outer binding, inside the receiver
// of an assignment pattern. Global mode leaves the statement whole: `includes` of an unknown
// element takes the array, string and iterator modules, and the computed iterator key and
// the loop take the iteration modules.
export function iteratorOf(list) {
  let method;
  ({ Array: { [Symbol.iterator]: method } } = pick(() => {
    for (const { includes } of list) use(includes);
  }));
  return method;
}
