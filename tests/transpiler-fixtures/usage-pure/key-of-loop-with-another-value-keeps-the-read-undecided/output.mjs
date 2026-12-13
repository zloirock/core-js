import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// A loop key keeps its native read when the test is undecided or the Symbol write runs after the first read.
export function undecided(r, flag) {
  var k,
    e = 2;
  for (flag && (k = _Symbol$iterator); e--;) {
    if (k && r[k]) return r[k];
    k = "@@iterator";
  }
}
export function writtenAfter(r) {
  var k,
    e = 2;
  for (; e--; k = _Symbol$iterator) {
    if (k && r[k]) return r[k];
    k = "@@iterator";
  }
}