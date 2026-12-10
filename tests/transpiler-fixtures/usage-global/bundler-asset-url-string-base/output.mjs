import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/web.url.constructor";
import "core-js/modules/web.url-search-params.constructor";
// Static specifier with a plain string base is ordinary URL construction and still polyfills.
export const base = new URL('./logo.svg', 'https://example.com');