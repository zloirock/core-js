import "core-js/modules/es.string.at";
// When a class static and a merged namespace export declare the same name (rejected by tsc),
// the type resolver deterministically prefers the class static (`string` -> `es.string.at` only).
class Container {
  // @ts-expect-error merged declarations tsc refuses are the shape under test
  static make(): string {
    return '';
  }
}
namespace Container {
  // @ts-expect-error merged declarations tsc refuses are the shape under test
  export function make(): number[] {
    return [];
  }
}
Container.make().at(0);