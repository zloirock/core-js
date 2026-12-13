// Chained `string` calls `.padStart().trim().at(0)` preserve `string` type and rewrite each call to `string/instance/*` in pure mode.
function f(s: string) { s.padStart(10, "0").trim().at(0); }
