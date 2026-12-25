// A loop can pass the variable it assigns to one of several functions, each reading a slot of its own. Such
// a call gives a part of what the variable already held, so the branches add nothing to one another, and
// the reads get the versions for any receiver.
export function byPosition(seeds) {
  const first = ([item]) => item;
  const second = ([, item]) => item;
  const third = ([,, item]) => item;
  for (const seed of seeds) {
    var { value: item } = item ? first(item) || second(item) || third(item) : seed;
  }
  return item.at(0);
}
export function byKey(seed, path) {
  const left = ({ left: node }) => node;
  const right = ({ right: node }) => node;
  for (const step of path) {
    var { value: node } = !node ? seed : step ? left(node) : right(node);
  }
  return node.includes('c');
}
