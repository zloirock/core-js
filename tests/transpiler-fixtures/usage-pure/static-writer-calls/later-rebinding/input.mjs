// The alias still names Reflect.set when it installs groupBy. Clearing it later leaves the installed function in place.
let put = Reflect.set;
put(Object, 'groupBy', () => 7);
put = null;
export const result = Object.groupBy();
