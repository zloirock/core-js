import _Map from "@core-js/pure/actual/map";
// A member assignment stores Map for a later new expression. This slot uses the whole Map entry.
const held = {
  k: Object
};
held.k = _Map;
use(new held.k());