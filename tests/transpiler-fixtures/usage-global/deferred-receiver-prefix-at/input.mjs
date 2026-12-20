// A retained receiver keeps its child claims and source effects through deferred rendering.
export let r;
export const effects = [];
const list = [1];
const {
  resolve
} = (list.at(0), globalThis.window)?.Promise;
r = typeof resolve;
