import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/web.url.constructor";
import "core-js/modules/web.url-search-params.constructor";
// `URL#searchParams` returns a `URLSearchParams`, so direct chained `.at(0)` injects no array/string polyfill.
new URL('https://example.com').searchParams.has('key');
new URL('https://example.com').searchParams.at(0);