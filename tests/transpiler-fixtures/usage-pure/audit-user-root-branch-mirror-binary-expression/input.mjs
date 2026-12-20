// A user object resolved through its own keys mirrors a proxy global: the effect-keyed assignment
// pattern renders once off the ponyfills and yields the original source object.
let hits = 0;
const src = { Object, Array };
let capturedBind, capturedFrom;
const captured = ({ Object: { keys: { [(hits++, 'bind')]: capturedBind } }, Array: { [(hits++, 'from')]: capturedFrom } } = src);
export const yielded = [captured === src, typeof capturedBind, typeof capturedFrom];
