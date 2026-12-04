// After Bag escapes to an unknown caller, the computed key still reads from the subclass.
class Bag extends Array {}
export function read(key) {
  return Bag[key];
}