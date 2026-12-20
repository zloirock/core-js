import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.keys";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
// JSX spread injects object-spread modules (`es.object.assign`, `es.object.get-own-property-symbols`)
// independently of the calls inside it (`es.object.from-entries`, `es.object.keys`).
const el = <div {...Object.fromEntries(pairs)} data-keys={Object.keys(props)} />;