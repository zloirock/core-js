import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// a param reassigned via MULTIPLE same-name destructuring writes to different globals. usage-global
// must union BOTH branches: M can be Object or Array at the call, so M.of needs es.array.of
// (Object has no static of). each reassignment Identifier must pair to its OWN `[M] = ...` by
// node identity; a by-name match collapses them onto the first and drops es.array.of.
function f(M, a, b) {
  const O = Object,
    A = Array;
  if (a) [M] = [O];
  if (b) [M] = [A];
  M.of(1);
}