import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// Negative numeric enum annotation narrows `p` to `number`: `.toFixed` injects `es.number.to-fixed`
// and `.at(0)` does not fall back to generic array/string `.at`.
enum Priority {
  Low = -1,
  Normal = 0,
  High = 1
}
declare const p: Priority;
p.toFixed(2);
// @ts-expect-error numeric enum has no .at method; verifies number narrowing suppresses generic .at
p.at(0);