// Array spread (`[...x]`) requires iterator polyfills while object spread (`{ ...y }`) requires
// `Object.assign` and `Object.getOwnPropertySymbols`.
const arr = [...x];
const obj = { ...y };
