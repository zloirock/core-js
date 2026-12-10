import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Static `accessor` fields narrow `Foo.items.at(-1)` to `es.array.at` and
// `Foo.label.includes('a')` to `es.string.includes`.
class Foo {
  static accessor items: number[] = [];
  static accessor label: string = '';
}
Foo.items.at(-1);
Foo.label.includes('a');