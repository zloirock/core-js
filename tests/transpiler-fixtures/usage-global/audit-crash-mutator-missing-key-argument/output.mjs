import "core-js/modules/es.reflect.define-property";
import "core-js/modules/es.reflect.delete-property";
import "core-js/modules/es.reflect.set";
import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Analyze a missing key argument on all four mutators. On an ordinary target, the defineProperty calls
// throw for the missing descriptor. The Reflect delete and set operations use the key 'undefined'.
Object.defineProperty(target);
Reflect.defineProperty(target);
Reflect.deleteProperty(target);
Reflect.set(target);
export const seen = rows.at(0);