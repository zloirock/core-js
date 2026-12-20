import "core-js/modules/es.array.at";
// Generic alias wrapping a TS constructor type `{ create: new () => T }` instantiates `T = string[]`,
// narrowing `new (getWrapper().create)().at(0)` strictly to `es.array.at`.
type Wrapper<T> = {
  create: new () => T;
};
function getWrapper(): Wrapper<string[]> {
  return {
    create: Array
  };
}
new (getWrapper().create)().at(0);