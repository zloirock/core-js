import "core-js/modules/es.array.at";
// A var may redeclare a parameter. The native leaf must not become a conflicting let.
// Known calls can still supply at on the argument in pure mode.
function read({
  at,
  // core-js-disable-next-line
  x
}) {
  if (at) {
    var x = 1;
  }
  return [at.call([7], 0), x];
}
read([3]);