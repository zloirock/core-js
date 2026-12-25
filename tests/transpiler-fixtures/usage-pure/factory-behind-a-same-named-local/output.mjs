import _Math$fround from "@core-js/pure/actual/math/fround";
// A local variable can have the name of an outer function and hold another function, whose body calls the
// outer one by that name. These are two calls of two functions, so the static method is found behind both.
function make() {
  return {
    get: () => Math
  };
}
function build() {
  return {
    tools: make()
  };
}
export function run() {
  const make = build;
  const {
    tools: {
      get
    }
  } = make();
  return _Math$fround(x);
}