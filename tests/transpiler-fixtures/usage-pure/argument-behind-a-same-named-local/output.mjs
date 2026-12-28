import _Math$fround from "@core-js/pure/actual/math/fround";
// A local variable can have the name of an outer object and hold a function that passes that object on.
// The argument it passes is the outer object, not the local the call goes through, so the static method is
// found in it.
const tools = {
  math: Math
};
function pick({
  math
}) {
  return math;
}
function build() {
  return pick(tools);
}
const services = {
  tools: build
};
export function run() {
  const {
    tools
  } = services;
  const math = tools();
  return _Math$fround(x);
}