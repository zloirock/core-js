// The selected array supplies both the extracted receiver and a neighbouring binding.
// Build that array only once, including the call in the extracted slot.
const [{ name }, count] = typeof Array !== 'undefined' ? [getUser(), 2] : [];
use(name, count);
