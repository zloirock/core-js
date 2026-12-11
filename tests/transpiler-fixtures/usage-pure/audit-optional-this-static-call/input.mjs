// Inside an exported static method, `this.from?.()` resolves to the inherited `Array.from`
// polyfill with a borrowed-receiver guard so subclass overrides and detached calls keep their
// receiver lookup and optional short-circuit. Inside an instance method `this.from` stays a plain
// optional lookup without static polyfill injection.
export class C extends Array {
  static a() {
    return this.from?.().at(0);
  }

  b() {
    return this.from?.().flat();
  }
}
