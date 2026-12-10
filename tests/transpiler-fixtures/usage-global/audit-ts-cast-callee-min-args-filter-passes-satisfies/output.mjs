import "core-js/modules/es.json.parse";
// `satisfies`-wrapped `(JSON.parse satisfies any)(jsonString, reviver)` peels the wrapper and emits `es.json.parse`.
(JSON.parse satisfies any)(jsonString, reviver);