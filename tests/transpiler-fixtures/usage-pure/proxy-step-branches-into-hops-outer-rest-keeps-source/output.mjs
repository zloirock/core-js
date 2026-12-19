import _globalThis from "@core-js/pure/actual/global-this";
// An outer object rest on a conditional proxy step keeps the source expression intact:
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
export function outerRestKeepsSource(flag) {
  let gb, of, rest;
  ({
    self: {
      Map: {
        groupBy: gb
      },
      Array: {
        of
      }
    },
    ...rest
  } = flag ? userRoot : _globalThis);
  return [gb, of, rest];
}