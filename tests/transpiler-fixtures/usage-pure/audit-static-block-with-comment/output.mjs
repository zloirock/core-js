import _at from "@core-js/pure/actual/instance/at";
// `static /*c*/ /*d*/ {` anchors `var _ref;` at the real open brace, not at a `{`
// inside the preceding comments.
class K {
  static /*foo {*/ /*bar*/
  {
    var _ref;
    _at(_ref = getArr()).call(_ref, -1);
  }
}
new K();