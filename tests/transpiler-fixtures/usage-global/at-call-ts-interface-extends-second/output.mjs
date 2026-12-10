import "core-js/modules/es.array.at";
// Interface extending `Array<string>` as its second base narrows `arr.at(0)` without an array initializer.
interface Mixin {
  id: number;
}
interface MyArray extends Mixin, Array<string> {}
declare const arr: MyArray;
arr.at(0);