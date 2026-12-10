// Self-closing JSX component tag `<Map data={x} />` is left untouched (no `Map` constructor
// polyfill is injected for a JSX tag name in pure mode).
const el = <Map data={x} />;
