import _Reflect from "@core-js/pure/actual/reflect";
// The default is the only namespace reaching this parameter. Its pure import
// on a second pass must keep the same definite store and the same static read.
function install(Reflect = _Reflect) {
  Reflect.apply.call(null, Reflect.set, null, [Object, 'groupBy', () => 47]);
}
install();
export const result = Object.groupBy();