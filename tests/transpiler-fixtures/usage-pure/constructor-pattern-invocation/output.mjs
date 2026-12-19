import _of from "@core-js/pure/actual/array/of";
// A class constructor runs its body at the matching new invocation.
// The default pattern and computed key keep their source evaluation order.
class Box {
  constructor([{
    of,
    [(effect(), 'extra')]: extra
  } = Array]) {
    of = _of;
    use(of, extra);
  }
}
new Box([void 0]);