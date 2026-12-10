import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Multiple defaulted constructor parameter-properties inject `es.map.*` solely from the default
// initializer (`: object` avoids masking by the type annotation).
export class Service {
  constructor(public readonly cache: object = new Map(), private items = [1, 2, 3]) {}
}
[Service];