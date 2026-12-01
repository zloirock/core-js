import "core-js/modules/es.string.at";
// A TypeScript parameter property declares the instance slot read after construction.
class Text {
  constructor(public value: string) {}
}
export const result = new Text('abc').value.at(0);