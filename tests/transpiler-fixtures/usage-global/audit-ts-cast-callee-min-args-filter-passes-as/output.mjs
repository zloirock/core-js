import "core-js/modules/es.json.parse";
// `as`-wrapped `(JSON.parse as any)(jsonString, reviver)` peels the cast and emits `es.json.parse`.
(JSON.parse as any)(jsonString, reviver);