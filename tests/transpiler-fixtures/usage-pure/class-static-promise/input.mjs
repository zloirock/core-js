// A subclass static keeps its receiver and the source evaluation order.
export const result = (() => {
class Bag extends Promise {} const result = Bag.withResolvers(); return result.promise instanceof Bag;
})();
