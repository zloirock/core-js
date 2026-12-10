import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.with-resolvers";
import "core-js/modules/es.global-this";
import "core-js/modules/es.number.constructor";
// A static method parameter pattern reads `Promise.withResolvers` through `= globalThis` and keeps `= Number` live.
export class Pending {
  static make({
    Promise: {
      withResolvers
    } = Number
  } = globalThis) {
    return withResolvers;
  }
}