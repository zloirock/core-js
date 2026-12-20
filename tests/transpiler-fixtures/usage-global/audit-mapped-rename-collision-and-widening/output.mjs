import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Mapped-type key collision (`as 'both'`) yields the union (`es.array.at` + `es.string.at`),
// while an injective template rename (`as `x${K & string}``) keeps `kept.xarr.includes(1)` narrow to Array.
type Source = {
  arr: number[];
  text: string;
};
type Collapsed = { [K in keyof Source as 'both']: Source[K] };
declare const collapsed: Collapsed;
export const first = collapsed.both.at(0);
type Kept = { [K in keyof Source as `x${K & string}`]: Source[K] };
declare const kept: Kept;
export const found = kept.xarr.includes(1);