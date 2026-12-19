import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The known argument and the receiver default are served independently via distinct statics.
// A caller's custom value still reaches the native pattern unchanged.
function readDefault({
  globalThis: {
    Array: {
      from
    }
  }
} = globalThis) {
  return from([7]);
}
function readSupplied({
  globalThis: {
    Array: {
      of
    }
  }
} = {
  globalThis: {
    Array: {
      of: () => [17]
    }
  }
}) {
  return of(7);
}
readDefault();
readDefault({
  globalThis: {
    Array: {
      from: () => [17]
    }
  }
});
readSupplied(globalThis);
readSupplied();