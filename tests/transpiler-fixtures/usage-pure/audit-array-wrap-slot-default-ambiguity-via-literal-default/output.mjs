import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
// A slot default is default-or-runtime: it fires only when the paired value IS undefined at runtime.
let t = [{}, {}];
// literal object default with an unknown pair gets a runtime constructor guard on Iterator.from
const [l0, {
  ns: N
} = {
  ns: _Iterator
}] = [...t];
export const viaLiteralDefault = (N === _Iterator ? _Iterator$from : N.from.bind(N))([0, 3]);