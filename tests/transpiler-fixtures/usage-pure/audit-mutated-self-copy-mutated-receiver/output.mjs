import _Array$from from "@core-js/pure/actual/array/from";
import _self from "@core-js/pure/actual/self";
// the identity self-copy exemption trusts its proxy receiver; a file that also REPLACES
// that receiver's slot turns the copy into a real install - both textual orders record. the
// receiver read ahead of its own replacement still reads the realm this build serves
String = _self.String;
self = {
  Promise: class FakePromise {}
};
Promise = self.Promise;
export const copiedBefore = String.raw({
  raw: ['a']
});
export const copiedAfter = Promise.try(() => 1);
// an untouched builtin keeps its substitution - the deopt is per-name
export const control = _Array$from('ab');