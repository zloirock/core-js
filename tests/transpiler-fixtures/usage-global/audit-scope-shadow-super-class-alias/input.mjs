// Superclass alias chains resolve each hop in its declaration scope despite inner shadows:
// `Derived` owns `Promise` and `MemberDerived` owns `Map`, so neither masks the other.
const Base = globalThis.Promise;
const Mid = Base;
function makeClass() {
  const Base = userLibrary;
  return class Derived extends Mid {
    static build() { return super.race([]); }
  };
}
export { makeClass };
const RealContainer = globalThis;
const Container = RealContainer;
function makeMemberClass() {
  const RealContainer = userObj;
  return class MemberDerived extends Container.Map {
    static build() { return super.groupBy([], x => x); }
  };
}
export { makeMemberClass };
