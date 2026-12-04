import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
// The IIFE destructures flatMap and the ordinary other property from one supplied array.
export const viaMixedProps = (_ref => {
  let flatMap = _flatMapMaybeArray(_ref);
  let {
    other
  } = _ref;
  return [flatMap, other];
})([1, 2]);