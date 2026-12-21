import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Object$defineProperty from "@core-js/pure/actual/object/define-property";
import _Object$getOwnPropertyDescriptor from "@core-js/pure/actual/object/get-own-property-descriptor";
import _Reflect$ownKeys from "@core-js/pure/actual/reflect/own-keys";
import _Set from "@core-js/pure/actual/set/constructor";
// A constructor stored in a container carries statics needed by retained native reads.
// The requirement follows named properties, array slots, selecting branches and getter results.
const shorthand = {
  Map: _Map
};
const {
  Map: {
    groupBy: viaShorthand
  },
  ...shorthandRest
} = shorthand;
const renamed = {
  M: _Map
};
const {
  M: {
    groupBy: viaRenamed
  },
  ...renamedRest
} = renamed;
const indexed = [_Map];
const [{}] = indexed,
  {
    groupBy: viaIndex,
    ...indexRest
  } = _Map;
// Guard groupBy on the realm branch before copying rest. The container still needs its full Map.
const selected = {
  Map: _Map
};
const _ref = _globalThis.window ?? selected,
  {
    groupBy: viaSelection
  } = _ref === _globalThis ? {
    groupBy: _Map$groupBy
  } : _ref.Map,
  selectionRest = (_ref2 => {
    const _ref7 = {};
    const _ref4 = _Reflect$ownKeys(typeof _ref2 === "object" || typeof _ref2 === "function" ? _ref2 : {
      ..._ref2
    });
    for (let _ref3 = 0; _ref3 < _ref4.length; _ref3 += 1) {
      const _ref5 = _ref4[_ref3];
      const _ref6 = _ref5 !== "Map" && _Object$getOwnPropertyDescriptor(_ref2, _ref5);
      if (_ref6 && _ref6.enumerable) _Object$defineProperty(_ref7, _ref5, {
        __proto__: null,
        value: _ref2[_ref5],
        enumerable: true,
        configurable: true,
        writable: true
      });
    }
    return _ref7;
  })(_ref);
// ... and the two negatives keep the narrow entry. A slot the pattern merely REACHES through stores
// nothing - a getter hands back the realm, and the realm's own binding answers its statics - and a
// key that names no static of the stored constructor asks nothing of the entry either
const reached = {
  get realm() {
    return _globalThis;
  }
};
const {
  realm: {
    Map: {
      groupBy: viaGetter
    }
  }
} = reached;
const custom = {
  Set: _Set
};
const {
  Set: {
    customZ: viaCustomKey
  },
  ...customRest
} = custom;
export { viaShorthand, viaRenamed, viaIndex, viaSelection, viaGetter, viaCustomKey };
export { shorthandRest, renamedRest, indexRest, selectionRest, customRest };