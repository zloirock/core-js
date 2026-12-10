// JSX spread injects object-spread modules (`es.object.assign`, `es.object.get-own-property-symbols`)
// independently of the calls inside it (`es.object.from-entries`, `es.object.keys`).
const el = <div {...Object.fromEntries(pairs)} data-keys={Object.keys(props)} />;
