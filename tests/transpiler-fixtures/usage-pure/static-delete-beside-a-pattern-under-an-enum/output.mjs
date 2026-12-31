import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
var _Array$fromWritten;
// The build must finish and respect a deletion in the moved class. The local
// enum hides the global name, so pure must check the receiver against the
// realm's Array. Global installs Array.from before the deletion.
export function remove(C: any) {
  enum Array {
    A
  }
  const parse = _JSON$parse;
  const Removal = class {
    static removed = delete C.from && (C !== _globalThis.Array || (_Array$fromWritten = true));
  };
  return Removal;
}
export function read(items: any) {
  remove(Array);
  return (!_Array$fromWritten ? {
    from: _Array$from.bind(Array)
  } : Array).from(items);
}