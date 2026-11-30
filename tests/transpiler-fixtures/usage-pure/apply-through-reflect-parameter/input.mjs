// Both invokers come from the supplied Reflect namespace. The following call
// must observe the method installed by Reflect.set.
function update(R) {
  R.apply.call(null, R.set, null, [Object, 'groupBy', () => 29]);
}
update(Reflect);
export const result = Object.groupBy();
