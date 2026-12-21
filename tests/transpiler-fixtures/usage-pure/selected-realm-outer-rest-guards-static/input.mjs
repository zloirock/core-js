// Outer rest prevents mirroring. Guard from on the captured Array before the rest
// copy, preserving the user method and excluding Array without another getter call.
const userObj = { Array: {} };
const useGlobal = globalThis.flag;
const { Array: { from }, ...rest } = useGlobal ? globalThis : userObj;
typeof from;
