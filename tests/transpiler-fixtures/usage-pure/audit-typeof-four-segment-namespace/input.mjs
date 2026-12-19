// Four-segment qualified `typeof Outer.Mid.Inner.fn` narrows a declared binding to Array
// (`_atMaybeArray`) without initializer masking.
declare namespace Outer {
  namespace Mid {
    namespace Inner {
      function fn(): number[];
    }
  }
}
declare const r: ReturnType<typeof Outer.Mid.Inner.fn>;
r.at(0);
