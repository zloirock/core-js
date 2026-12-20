// A quoted object key names a property. Read its instance method
// without using a positional iterator step.
let read;
({ 'content-type': { includes: read } } = headers);
use(read);
