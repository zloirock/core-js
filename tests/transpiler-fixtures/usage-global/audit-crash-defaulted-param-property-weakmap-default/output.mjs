import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.weak-map.constructor";
import "core-js/modules/es.weak-map.get-or-insert";
import "core-js/modules/es.weak-map.get-or-insert-computed";
import "core-js/modules/web.dom-collections.iterator";
// Defaulted constructor parameter-property (`public cache: object = new WeakMap()`) does not
// crash scope crawl and injects `es.weak-map.*` solely from its default initializer.
export class Service {
  constructor(public cache: object = new WeakMap()) {}
}
[Service];