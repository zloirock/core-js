import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `Date.parse(...)` narrows to `number`: `.toFixed(2)` emits `es.number.to-fixed` while `.at(0)` emits no array/string `.at`.
Date.parse("2024-01-01").toFixed(2);
Date.parse("2024-01-01").at(0);