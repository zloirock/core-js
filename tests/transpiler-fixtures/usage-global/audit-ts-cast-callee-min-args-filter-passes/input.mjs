// Bare `JSON.parse(jsonString, reviver)` crosses the min-args:2 threshold and emits `es.json.parse`.
JSON.parse(jsonString, reviver);
