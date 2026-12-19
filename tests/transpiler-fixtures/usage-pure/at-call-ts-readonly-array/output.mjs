import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A readonly array type still selects the array at helper.
declare const x: Readonly<string[]>;
_atMaybeArray(x).call(x, 0);