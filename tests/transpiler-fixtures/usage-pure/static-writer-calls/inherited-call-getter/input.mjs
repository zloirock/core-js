// The inherited getter supplies the invoker and its returned function receives f as this.
function f() { return Object; }
const proto = {
  get call() {
    return function () {
      const owner = this;
      return { groupBy() { return owner === f ? 86 : 0; } };
    };
  },
};
Reflect.setPrototypeOf(f, proto);
export const result = f.call(null).groupBy('a', String);
