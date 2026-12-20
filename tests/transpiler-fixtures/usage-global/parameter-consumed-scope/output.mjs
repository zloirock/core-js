import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Defaults resolve where parameters are declared (`of` avoids ArrayPattern's `from` mask),
// while an earlier parameter named Array shadows the global default (`fromAsync` stays absent).
function read([{
  of
} = Array]) {
  return of;
}
function caller(Array) {
  return [read([]), read([Array])];
}
function parameter(Array, [{
  fromAsync
} = Array]) {
  return fromAsync;
}
function ownOf(value) {
  return value;
}
function ownFromAsync(value) {
  return value;
}
caller({
  of: ownOf
});
parameter({
  fromAsync: ownFromAsync
}, []);
parameter({
  fromAsync: ownFromAsync
}, [undefined]);