import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Flow nullable (`?T`) and union (`T | null`) parameter wrappers degrade a present-but-opaque
// argument to generic dispatch instead of leaking the declared `= string` default.
declare var opaque: Foo;
function nullable<T = string>(x: ?T): T {
  return (x: any);
}
nullable(opaque).at(0);
function unioned<T = string>(x: T | null): T {
  return (x: any);
}
unioned(opaque).includes(1);