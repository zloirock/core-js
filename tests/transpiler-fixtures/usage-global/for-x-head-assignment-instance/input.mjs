// Assignment heads keep writing their original targets on every iteration.
// Distinct polymorphic methods separate the two known-Array loops from the unknown-iterable loop.
let at, includes;
for ({ at } of [[1, 2], [3, 4]]) consume(at);
consume(at);
const target = {};
outer: for ({ find: target.method } of [[5, 6]]) {
  consume(target.method);
  continue outer;
}
for ({ includes } of unknownRows) consume(includes);
