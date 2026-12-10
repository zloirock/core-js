// Nested destructuring `const [{ name, tags }] = rows` narrows both string and array slots on
// the init path; distinct multi-family `.at` and `.includes` keep each slot observable.
declare const rows: { name: string; tags: number[] }[];
const [{ name, tags }] = rows;
name.at(0);
tags.includes(1);
export {};
