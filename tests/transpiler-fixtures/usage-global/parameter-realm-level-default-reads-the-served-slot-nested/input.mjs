// A nested `self.Promise` parameter pattern reads through `= globalThis` and keeps `= DOMException` live.
export function nested({ self: { Promise: { any } = DOMException } } = globalThis) {
  return any;
}
