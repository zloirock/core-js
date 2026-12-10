// A subclass static keeps its receiver and the source evaluation order.
export const result = (() => {
class Base extends Array {} class Bag extends Base { static read() { return super.from([3]); } } return Bag.read() instanceof Bag;
})();
