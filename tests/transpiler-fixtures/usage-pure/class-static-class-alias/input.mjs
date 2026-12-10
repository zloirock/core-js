// A subclass static keeps its receiver and the source evaluation order.
export const result = (() => {
class Bag extends Array {} const B = Bag; return B.of(3) instanceof Bag;
})();
