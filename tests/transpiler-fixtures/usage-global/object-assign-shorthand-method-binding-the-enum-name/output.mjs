import "core-js/modules/es.object.assign";
import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The build must complete: a shorthand method in `Object.assign` that may write a slot of a merged enum
// has no write target of its own to look at. Its parameter named after the enum belongs to the method.
// The possible write leaves the type of `E[0]` open, so both families of `at` load.
enum E {
  A = 0
}
enum E {
  B = 1
}
declare const other: {
  E: any;
};
Object.assign(other.E, {
  '0'(E: any) {}
});
use(E[0].at(0));