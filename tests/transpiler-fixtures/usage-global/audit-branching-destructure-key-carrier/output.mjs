import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Finite computed keys contribute every reachable static in global output; `fromAsync` and `of`
// keep both array-wrap branches observable independently of array-pattern syntax.
[{
  [flag ? "fromAsync" : "of"]: viaArrayWrap
} = {}] = [Array];
(function ({
  [flag ? "assign" : "entries"]: viaIife
}) {})(Object);
({
  [flag ? "fromEntries" : "values"]: viaAssign
} = Object);