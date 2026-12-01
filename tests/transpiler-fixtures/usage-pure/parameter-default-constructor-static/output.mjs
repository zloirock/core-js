import _Array$from from "@core-js/pure/actual/array/from";
// The omitted argument uses Array.from; a supplied object keeps its own method and receiver.
function read(C = Array) {
  return _Array$from.call.call(C === Array ? _Array$from : C.from, C, [8])[0];
}
read();
read(undefined);
read({
  from() {
    return [this.value];
  },
  value: 29
});