// Defaulted constructor parameter-property (`public cache: object = new WeakMap()`) does not
// crash scope crawl and injects `es.weak-map.*` solely from its default initializer.
export class Service {
  constructor(public cache: object = new WeakMap()) {}
}
[Service];
