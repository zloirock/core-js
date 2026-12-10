// Destructuring a nullable string-array union narrows each element to `string` (`at` and `includes` stay string-only).
type Nullable = null | undefined;
declare const items: string[] | Nullable;
const [first, second] = items;
first.at(0).strike();
second.includes('a');
