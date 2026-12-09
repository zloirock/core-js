// An array-wrapped destructure runs before the later static write and captures the pre-write value.
const [{
  entries: entriesAlias
}] = [Object];
Object.entries = entriesPatch;
export const r10 = entriesAlias;