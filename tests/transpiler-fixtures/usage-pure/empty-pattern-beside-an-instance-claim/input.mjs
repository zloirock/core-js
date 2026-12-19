// The empty pattern still reads and coerces the neighbouring property.
// Keep it after extracting the instance read.
const { at, missing: {} } = getObj();
use(at);
