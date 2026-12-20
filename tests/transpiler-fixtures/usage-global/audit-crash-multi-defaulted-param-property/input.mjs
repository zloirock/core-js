// Multiple defaulted constructor parameter-properties inject `es.map.*` solely from the default
// initializer (`: object` avoids masking by the type annotation).
export class Service {
  constructor(public readonly cache: object = new Map(), private items = [1, 2, 3]) {}
}
[Service];
