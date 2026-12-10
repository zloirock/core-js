import _Promise$all from "@core-js/pure/actual/promise/all";
import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
// Two immediately adjacent static-call statements separated only by `;` (`Promise.resolve(1);Promise.all([]);`):
// both rewrites apply cleanly without corrupting the statement boundary between them.
_Promise$resolve(1);
_Promise$all([]);