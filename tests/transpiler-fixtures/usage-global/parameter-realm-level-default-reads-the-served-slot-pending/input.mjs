// A static method parameter pattern reads `Promise.withResolvers` through `= globalThis` and keeps `= Number` live.
export class Pending {
  static make({ Promise: { withResolvers } = Number } = globalThis) {
    return withResolvers;
  }
}
