// The default is the only namespace reaching this parameter. Its pure import
// on a second pass must keep the same definite store and the same static read.
function install(Reflect = globalThis.Reflect) {
  Reflect.apply.call(null, Reflect.set, null, [Object, 'groupBy', () => 47]);
}
install();
export const result = Object.groupBy();
