// Inline spread `[undefined, 'ab']` takes the Array default for slot 0 (`.toSorted`/`.at`) and String for slot 1 (`.includes`).
const [viaPresence = [1], viaPresent = [1]] = [...[undefined, 'ab']];
viaPresence.toSorted();
viaPresence.at(0);
viaPresent.includes('a');
export { viaPresence, viaPresent };
