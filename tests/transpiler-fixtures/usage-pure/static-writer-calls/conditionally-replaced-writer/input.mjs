// Skipping the installer must use the polyfill even when the native method exists but is broken.
function install(C) { C.groupBy = () => 81; }
let write = install;
if (skip) write = () => {};
write(Object);
export const result = Object.groupBy('a', String);
