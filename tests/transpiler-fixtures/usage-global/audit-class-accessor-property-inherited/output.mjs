import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Subclass-inherited `accessor` fields narrow `b.items.at(-1)` to `es.array.at` and
// `b.label.includes('a')` to `es.string.includes`.
class Foo {
  accessor items: number[] = [];
  accessor label: string = '';
}
class Bar extends Foo {}
declare const b: Bar;
b.items.at(-1);
b.label.includes('a');