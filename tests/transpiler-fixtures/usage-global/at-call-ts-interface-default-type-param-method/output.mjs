import "core-js/modules/es.string.at";
// Interface default type parameter `<T = string>` narrows `x.process().at(0)` to `es.string.at` only.
interface Processor<T = string> {
  process(): T;
}
function foo(x: Processor) {
  x.process().at(0);
}