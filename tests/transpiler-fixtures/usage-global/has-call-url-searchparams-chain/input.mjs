// `URL#searchParams` returns a `URLSearchParams`, so direct chained `.at(0)` injects no array/string polyfill.
new URL('https://example.com').searchParams.has('key');
new URL('https://example.com').searchParams.at(0);
