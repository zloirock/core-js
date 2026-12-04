// The IIFE receives a string and binds its at method to the aliased parameter property.
export const viaStringArg = (({ at: atStr }) => atStr)("abc");
