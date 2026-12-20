// A computed method key evaluates with the enclosing `this`, including inside an arrow function,
// while the method body keeps its own receiver.
const o = { [this.Symbol.iterator]() { return this; } };
const make = () => ({ [this.Symbol.asyncIterator]() { return this; } });
