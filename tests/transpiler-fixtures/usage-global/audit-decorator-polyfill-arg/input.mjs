// Decorator argument `new Set()` is scanned and injects `es.set.*` independently of the
// decorator lowering's own `Map`/`WeakMap` scaffold.
@inject(new Set()) class C {}
