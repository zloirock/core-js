// A pattern reading a static and an instance member off a value it must evaluate once - a call, a
// getter, a sequence ending in either - memoizes that value ahead of both reads. Distinct statics
// and distinct Function.prototype properties (`name`, `Symbol.hasInstance`) keep each row observable.
function make() { return Map; }
const { groupBy: fromCall, name: callName } = make();
class Holder { static get made() { return Promise; } }
const { try: fromGetter, [Symbol.hasInstance]: getterHasInstance } = Holder.made;
let n = 0;
const { from: fromSequence, length: sequenceLength } = (n++, make2());
function make2() { return Iterator; }
use(fromCall, callName, fromGetter, getterHasInstance, fromSequence, sequenceLength, n);
