// Decorator factory with a rest-param signature still allows polyfill detection inside the
// decorated class body (`new Set()`, distinct from decorator syntax's `Map`).
function withTags(first: string, ...rest: string[]) {
  return function (value: unknown, ctx: ClassDecoratorContext) {
    return value;
  };
}
// @ts-expect-error the decorator is an opaque read probe, not a callable tsc can check
@withTags('a', 'b', 'c')
class Tagged {
  s = new Set();
}
new Tagged();
