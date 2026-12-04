import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Spreading held into an object exposes its receiver and keeps the instance lookup generic. An intervening
// array spread only iterates held, preserving the narrow array lookup even inside an outer object spread.
export function arrayInArray() {
  const held = {
    items: [1],
    read() {
      var _ref;
      return _atMaybeArray(_ref = this.items).call(_ref, 0);
    }
  };
  return [held.read(), [...[...held]]];
}
export function objectInObject() {
  const held = {
    items: [1],
    read() {
      var _ref2;
      return _includes(_ref2 = this.items).call(_ref2, 1);
    }
  };
  return [held.read(), {
    ...{
      ...held
    }
  }];
}
export function objectInsideArray() {
  const held = {
    items: [1],
    read() {
      var _ref3;
      return _at(_ref3 = this.items).call(_ref3, 0);
    }
  };
  return [held.read(), [...{
    ...held
  }]];
}
export function arrayInsideObject() {
  const held = {
    items: [1],
    read() {
      var _ref4;
      return _includesMaybeArray(_ref4 = this.items).call(_ref4, 1);
    }
  };
  return [held.read(), {
    ...[...held]
  }];
}