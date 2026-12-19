// The borrowed function can have its own call. A cast around it must preserve
// the escape of the receiver and its stored constructor.
const owner = { init() {}, C: Map };
const init = owner.init;
(init as any).call = capture;
(init as any).call(owner);
export const size = new Map().size;
