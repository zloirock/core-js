import _at from "@core-js/pure/actual/instance/at";
// Imported binding called as an instance method: without a known receiver type, `items.at(0)`
// must fall back to generic instance dispatch (`_at`).
import { items } from './data';
var _ref;
const result = _at(_ref = items).call(_ref, 0);