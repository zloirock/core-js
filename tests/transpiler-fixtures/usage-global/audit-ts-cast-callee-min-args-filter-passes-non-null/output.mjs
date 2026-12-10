import "core-js/modules/es.json.parse";
// Non-null-wrapped `JSON.parse!(jsonString, reviver)` peels the assertion and emits `es.json.parse`.
JSON.parse!(jsonString, reviver);