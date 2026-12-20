import _Map from "@core-js/pure/actual/map";
// The borrowed function can have its own call. A cast around it must preserve
// the escape of the receiver and its stored constructor.
const owner = {
  init() {},
  C: _Map
};
const init = owner.init;
(init as any).call = capture;
(init as any).call(owner);
export const size = new _Map().size;