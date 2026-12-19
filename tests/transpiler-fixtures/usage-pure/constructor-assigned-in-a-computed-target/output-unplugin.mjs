import _Array$of from "@core-js/pure/actual/array/of";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _at from "@core-js/pure/actual/instance/at";
import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";

var _ref;

// Rendering the key can move the assignment into a conditional branch.
let C, name;

const sink = {};

(
	null == _Array$of
		? _Array$of[""]
		: sink[(C = _Map, _Map).custom] = (_ref = _at(_Array$of)) === void 0 ? 17 : _ref,
	name = _nameMaybeFunction(Array)
);

use(name, (C === _Map ? _Map$groupBy : C.groupBy.bind(C))([1], (value) => value));