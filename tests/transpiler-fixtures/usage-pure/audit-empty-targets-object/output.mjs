import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// An empty targets object requests local lookup. With no config, both receivers need their own at import.
_atMaybeString('str').call('str', -1);
_atMaybeArray(_ref = [1, 2]).call(_ref, 0);