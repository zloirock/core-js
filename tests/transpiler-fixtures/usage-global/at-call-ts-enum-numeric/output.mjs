import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// Numeric enum annotation narrows `s` to `number`: `.toFixed` injects `es.number.to-fixed`
// and `.at(0)` does not fall back to generic array/string `.at`.
enum Status {
  Active,
  Inactive,
  Pending
}
declare const s: Status;
s.toFixed(2);
// @ts-expect-error numeric enum has no .at method; verifies number narrowing suppresses generic .at
s.at(0);