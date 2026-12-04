// After Bag escapes to an unknown caller, its named static read stays on the subclass.
class Bag extends Array {}
hand(Bag);
export const value = Bag.of(3);
