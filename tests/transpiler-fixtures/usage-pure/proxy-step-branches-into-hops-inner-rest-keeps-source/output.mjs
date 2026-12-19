import _globalThis from "@core-js/pure/actual/global-this";
// An inner object rest under a conditional proxy step keeps the source expression intact:
// only the proxy-global identifier substitutes, leaving the destructure native.
const userRoot = {
  self: {
    Map: {
      groupBy: () => 'U'
    },
    Array: {
      prototype: {
        at: () => 'U'
      }
    }
  }
};
export function innerRestKeepsSource(flag) {
  let gb, rest;
  ({
    self: {
      Map: {
        groupBy: gb
      },
      ...rest
    }
  } = flag ? userRoot : _globalThis);
  return [gb, rest];
}