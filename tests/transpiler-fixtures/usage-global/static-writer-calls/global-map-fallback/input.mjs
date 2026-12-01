// The source selects the global Map. Reading groupBy from it requires the global static polyfill.
const { groupBy } = Map ?? { groupBy: null };
export const result = groupBy?.([], String);
