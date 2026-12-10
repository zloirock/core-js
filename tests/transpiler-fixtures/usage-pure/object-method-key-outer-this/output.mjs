import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// A computed method key evaluates with the enclosing `this`, including inside an arrow function,
// while the method body keeps its own receiver.
const o = {
  [_Symbol$iterator]() {
    return this;
  }
};
const make = () => ({
  [_Symbol$asyncIterator]() {
    return this;
  }
});