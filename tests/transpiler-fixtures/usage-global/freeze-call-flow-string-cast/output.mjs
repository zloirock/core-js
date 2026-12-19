import "core-js/modules/es.object.freeze";
// Flow string cast `(x: string)` proves a primitive so `Object.freeze` injects `es.object.freeze`.
Object.freeze((x: string));