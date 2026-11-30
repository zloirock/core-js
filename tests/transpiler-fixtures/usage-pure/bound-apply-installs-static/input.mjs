// The saved invoker writes the method read by the following call. Keep that read on its original owner.
const install = Reflect.apply.bind(null, Reflect.set, null);
install([Object, 'groupBy', () => 7]);
export const result = Object.groupBy();
