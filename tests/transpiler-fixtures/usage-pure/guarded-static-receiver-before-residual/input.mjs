// Capture the original receiver before reading name. Its getter can change C.
// The static guard and the native extra slot must use that same receiver.
let C = flag ? Array : user;
export function rebind() { C = other; }
const { name: label, from, extra } = C;
use(label, from, extra);
