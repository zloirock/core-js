var _flatMaybeArray = require("@core-js/pure/actual/array/instance/flat");
// .cts (CommonJS TypeScript) filename alone defaults the import style to `require(...)`
// rather than ESM `import`, without any `module.exports` cue in the file body.
const x: number = 1;
_flatMaybeArray(arr)?.call(arr);