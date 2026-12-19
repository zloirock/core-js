import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// The iterator installs the function that the later call receives from box.go.
const box = {
  go() {}
};
function install(C) {
  C.groupBy = () => 81;
}
const proto = Array.prototype;
const previous = _getIteratorMethod(proto);
try {
  proto[_Symbol$iterator] = function* () {
    yield box;
    yield 'go';
    yield install;
  };
  _Reflect$set(...[]);
} finally {
  proto[_Symbol$iterator] = previous;
}
box.go(Object);
export const result = Object.groupBy('a', String);