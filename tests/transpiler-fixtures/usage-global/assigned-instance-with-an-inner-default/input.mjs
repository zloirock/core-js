// Both the supplied slot and its fallback flow to the instance read.
// Evaluate the fallback only for undefined.
let at;
({ data: { at } = {} } = obj);
use(at);
