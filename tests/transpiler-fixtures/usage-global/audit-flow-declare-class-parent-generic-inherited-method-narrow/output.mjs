import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Generic Flow `declare class Base<T>` substitutes `extends Base<string>` into `items(): T[]`,
// narrowing `.at(0)` to `es.array.at` and `.includes('a')` strictly to `es.string.includes`.
declare class Base<T> {
  items(): T[]
}
class Sub extends Base<string> {}
new Sub().items().at(0).includes('a');