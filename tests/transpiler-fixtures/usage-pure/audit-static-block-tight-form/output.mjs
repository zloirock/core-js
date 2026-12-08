import _includes from "@core-js/pure/actual/instance/includes";
// Static block without space between `static` and `{` still hosts `var _ref;`
// inside the block body.
class C {
  static {
    var _ref;
    _includes(_ref = getArr()).call(_ref, 2);
  }
}
new C();