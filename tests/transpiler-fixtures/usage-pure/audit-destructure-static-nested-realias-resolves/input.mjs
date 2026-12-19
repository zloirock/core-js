// A constructor alias inside a literal wrapper retains its native static read.
// Following the alias still narrows the `from` result to Array (`at` and `includes`).
const Foo = Array;
const wrapper = { a: Foo };
const { a: { from } } = wrapper;
const arr = from('hi');
arr.at(0);
arr.includes('h');
