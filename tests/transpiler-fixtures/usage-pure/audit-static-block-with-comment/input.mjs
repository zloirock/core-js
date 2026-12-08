// `static /*c*/ /*d*/ {` anchors `var _ref;` at the real open brace, not at a `{`
// inside the preceding comments.
class K {
  static /*foo {*/ /*bar*/ {
    getArr().at(-1);
  }
}
new K();
