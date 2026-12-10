import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// A `||` / `??` parameter default whose left always yields a constructor through a call, an IIFE,
// a static container slot, a class static, or a sequence expression mirrors that left into a
// literal whose non-polyfilled keys read off the preserved left argument.
const mkM = () => _Map;
const box = {
  U: _Map
};
class K {
  static U = _Map;
}
export function viaCall({
  groupBy,
  prototype
} = function (_ref) {
  return {
    groupBy: _Map$groupBy,
    get prototype() {
      return _ref.prototype;
    }
  };
}(mkM())) {
  return [groupBy, prototype];
}
export function viaIife({
  groupBy,
  prototype
} = function (_ref2) {
  return {
    groupBy: _Map$groupBy,
    get prototype() {
      return _ref2.prototype;
    }
  };
}((() => _Map)())) {
  return [groupBy, prototype];
}
export function viaSlot({
  groupBy,
  prototype
} = function (_ref3) {
  return {
    groupBy: _Map$groupBy,
    get prototype() {
      return _ref3.prototype;
    }
  };
}(box.U)) {
  return [groupBy, prototype];
}
export function viaStatic({
  groupBy,
  prototype
} = function (_ref4) {
  return {
    groupBy: _Map$groupBy,
    get prototype() {
      return _ref4.prototype;
    }
  };
}(K.U)) {
  return [groupBy, prototype];
}
export function viaSequence({
  groupBy,
  prototype
} = function (_ref5) {
  return {
    groupBy: _Map$groupBy,
    get prototype() {
      return _ref5.prototype;
    }
  };
}((0, mkM()))) {
  return [groupBy, prototype];
}
function local({
  groupBy,
  prototype
} = function (_ref6) {
  return {
    groupBy: _Map$groupBy,
    get prototype() {
      return _ref6.prototype;
    }
  };
}(mkM())) {
  return [groupBy, prototype];
}
export const viaLocal = local();