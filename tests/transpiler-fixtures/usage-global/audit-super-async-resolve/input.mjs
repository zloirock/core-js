// Async static method reading `super.try(...)` on an extended `Promise` injects `es.promise.try`
// beyond the async Promise constructor bundle.
class C extends Promise { static async m() { return super.try(() => 1); } }
