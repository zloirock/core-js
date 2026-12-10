import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Instance `accessor` fields narrow `f.items.at(-1)` to `es.array.at` and
// `f.label.includes('a')` to `es.string.includes`.
class Foo {
  accessor items: number[] = [];
  accessor label: string = '';
}
declare const f: Foo;
f.items.at(-1);
f.label.includes('a');