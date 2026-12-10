// Overwriting a callable object-literal slot with a string literal (`box.data = "1020"`) narrows
// `box.data.includes("02")` to `_includesMaybeString` in pure (the global twin checks module set).
const box = { data: () => 1 };
box.data = "1020";
export const result = box.data.includes("02");
