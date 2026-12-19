// A loop key keeps its native read when the test is undecided or the Symbol write runs after the first read.
export function undecided(r, flag) {
  var k, e = 2;
  for (flag && (k = Symbol.iterator); e--;) {
    if (k && r[k]) return r[k];
    k = "@@iterator";
  }
}
export function writtenAfter(r) {
  var k, e = 2;
  for (; e--; k = Symbol.iterator) {
    if (k && r[k]) return r[k];
    k = "@@iterator";
  }
}
