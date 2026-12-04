// A getter on the supplied root leaves the pattern reading its own properties. Keep the getter and computed
// key effects in order.
let hits = 0;
const getterRoot = {
  Object,
  get Array() {
    hits++;
    return Array;
  }
};
let getterBind, getterFrom;
({
  Object: {
    keys: {
      [(hits++, 'bind')]: getterBind
    }
  },
  Array: {
    [(hits++, 'from')]: getterFrom
  }
} = getterRoot);
export const behindGetter = [typeof getterBind, typeof getterFrom];