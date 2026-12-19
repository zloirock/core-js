// Vue SFC virtual id `Component.vue?vue&type=script&lang=cts`: unplugin lifts `lang=cts` to CJS
// (`require`) while Babel receives the same filename but does not infer CJS from the query string
// and keeps ESM (`import`, hence the `output-unplugin.mjs` sidecar).
const x = 1 as number;
arr.at(0);
str.replaceAll('a', 'b');
Array.from(it);
