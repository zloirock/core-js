// Static block without space between `static` and `{` still hosts `var _ref;`
// inside the block body.
class C {
  static{
    getArr().includes(2);
  }
}
new C();
